import mongoose from 'mongoose';
import { Expense, User } from '../models/index.js';
import { expenseValidator, mongoIdValidator, paginationValidator } from '../utils/validators.js';
import { validationResult } from 'express-validator';
import { splitEqually, calculatePercentageShare, validateSplitTotal } from '../utils/calculations.js';

// @desc    Create new expense
// @route   POST /api/expenses
// @access  Private
export const createExpense = async (req, res) => {
  try {
    // DEBUG: Log the incoming request body
    console.log('=== CREATE EXPENSE REQUEST ===');
    console.log('req.body:', JSON.stringify(req.body, null, 2));
    console.log('req.user:', req.user?.id);

    const {
      title,
      description,
      amount,
      currency,
      paidBy,
      splitMethod,
      splitDetails,
      category,
      date,
      notes,
      participants
    } = req.body;

    // ============================================
    // EXPLICIT OBJECTID VALIDATION (Phase 1)
    // ============================================
    
    // Validate paidBy (payer ID)
    if (!paidBy) {
      return res.status(400).json({
        success: false,
        message: 'Validation Error: paidBy is required'
      });
    }
    
    if (!mongoose.Types.ObjectId.isValid(paidBy)) {
      console.log('Invalid payer ID:', paidBy);
      return res.status(400).json({
        success: false,
        message: `Validation Error: paidBy: Invalid payer ID '${paidBy}' - Must be a valid 24-character MongoDB ObjectId`
      });
    }

    // Validate participants array
    let validParticipants = participants || [];
    
    if (!Array.isArray(validParticipants)) {
      return res.status(400).json({
        success: false,
        message: 'Validation Error: participants must be an array'
      });
    }

    // Check for empty participants array
    if (validParticipants.length === 0 && splitMethod !== 'equal') {
      return res.status(400).json({
        success: false,
        message: 'Validation Error: participants is required for custom/percentage splits'
      });
    }

    // Validate each participant ID
    const invalidParticipantIds = validParticipants.filter(id => 
      !id || !mongoose.Types.ObjectId.isValid(id.toString())
    );
    
    if (invalidParticipantIds.length > 0) {
      console.log('Invalid participant IDs:', invalidParticipantIds);
      return res.status(400).json({
        success: false,
        message: `Validation Error: participants[0]: Invalid participant ID '${invalidParticipantIds[0]}'; participants[${invalidParticipantIds.length > 1 ? '...' : ''}]: All participant IDs must be valid 24-character MongoDB ObjectIds`,
        invalidIds: invalidParticipantIds
      });
    }

    // Validate splitDetails if provided
    if (splitDetails && Array.isArray(splitDetails)) {
      const invalidUserIds = splitDetails.filter(d => 
        !d.user || !mongoose.Types.ObjectId.isValid(d.user.toString())
      );
      
      if (invalidUserIds.length > 0) {
        console.log('Invalid user IDs in splitDetails:', invalidUserIds);
        return res.status(400).json({
          success: false,
          message: `Validation Error: splitDetails[0].user: Invalid user ID '${invalidUserIds[0].user}' - Must be a valid MongoDB ObjectId`
        });
      }
    }

    // Check validation errors from express-validator
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorArray = errors.array();
      console.log('Validation errors:', errorArray);
      
      // Build a comprehensive error message
      const errorMessages = errorArray.map(err => {
        const field = err.path || err.param;
        const msg = err.msg || err.message;
        return `${field}: ${msg}`;
      }).join('; ');

      return res.status(400).json({
        success: false,
        message: `Validation failed: ${errorMessages}`,
        errors: errorArray
      });
    }

    // Verify payer exists in database
    const payer = await User.findById(paidBy);
    if (!payer) {
      console.log('Payer not found for ID:', paidBy);
      return res.status(404).json({
        success: false,
        message: 'Payer not found - The payer ID does not match any user in the database'
      });
    }

    // Get participants (use splitDetails or all active users)
    let expenseParticipants = participants || [];
    
    if (splitMethod === 'equal') {
      // For equal split, use provided participants or all active users
      if (expenseParticipants.length === 0) {
        const allUsers = await User.find({ isActive: true });
        expenseParticipants = allUsers.map(u => u._id);
      }
    } else {
      // For custompercentage split, participants/ must be provided in splitDetails
      if (!splitDetails || splitDetails.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Split details are required for custom/percentage splits'
        });
      }
    }

    // Prepare split details
    let processedSplitDetails = [];
    
    if (splitMethod === 'equal') {
      const shares = splitEqually(amount, expenseParticipants.length);
      processedSplitDetails = expenseParticipants.map((userId, index) => ({
        user: userId,
        share: shares[index],
        shareType: 'amount',
        isPaid: userId.toString() === paidBy.toString(), // Payer's share is already "paid"
        paidAt: userId.toString() === paidBy.toString() ? new Date() : null
      }));
    } else if (splitMethod === 'custom') {
      // Validate total custom amounts
      const totalCustom = splitDetails.reduce((sum, d) => sum + d.share, 0);
      if (Math.abs(totalCustom - amount) > 0.02) {
        return res.status(400).json({
          success: false,
          message: `Custom split amounts must equal the total. Total: ${totalCustom}, Amount: ${amount}`
        });
      }

      processedSplitDetails = splitDetails.map(detail => ({
        user: detail.user,
        share: detail.share,
        shareType: 'amount',
        isPaid: detail.user.toString() === paidBy.toString(),
        paidAt: detail.user.toString() === paidBy.toString() ? new Date() : null
      }));
    } else if (splitMethod === 'percentage') {
      const totalPercentage = splitDetails.reduce((sum, d) => sum + d.share, 0);
      if (Math.abs(totalPercentage - 100) > 0.1) {
        return res.status(400).json({
          success: false,
          message: 'Percentage split must total 100%'
        });
      }

      processedSplitDetails = splitDetails.map(detail => ({
        user: detail.user,
        share: calculatePercentageShare(amount, detail.share),
        shareType: 'percentage',
        isPaid: detail.user.toString() === paidBy.toString(),
        paidAt: detail.user.toString() === paidBy.toString() ? new Date() : null
      }));
    }

    // Create expense
    const expense = await Expense.create({
      title,
      description,
      amount,
      currency: currency || 'PKR',
      paidBy,
      splitMethod,
      splitDetails: processedSplitDetails,
      category: category || 'other',
      date: date || new Date(),
      notes,
      createdBy: req.user.id
    });

    // Populate and return
    await expense.populate([
      { path: 'paidBy', select: 'name email' },
      { path: 'splitDetails.user', select: 'name email' },
      { path: 'createdBy', select: 'name email' }
    ]);

    res.status(201).json({
      success: true,
      data: expense
    });
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating expense'
    });
  }
};

// @desc    Get all expenses
// @route   GET /api/expenses
// @access  Private
export const getExpenses = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sortBy = 'date',
      sortOrder = 'desc',
      category,
      paidBy,
      startDate,
      endDate,
      status
    } = req.query;

    // Build query
    const query = { isDeleted: false };

    if (category) query.category = category;
    if (paidBy) query.paidBy = paidBy;
    if (status) query.status = status;
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get expenses
    const expenses = await Expense.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('paidBy', 'name email')
      .populate('splitDetails.user', 'name email')
      .populate('createdBy', 'name email');

    // Get total count
    const total = await Expense.countDocuments(query);

    res.json({
      success: true,
      data: expenses,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching expenses'
    });
  }
};

// @desc    Get single expense
// @route   GET /api/expenses/:id
// @access  Private
export const getExpense = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const expense = await Expense.findById(req.params.id)
      .populate('paidBy', 'name email')
      .populate('splitDetails.user', 'name email')
      .populate('createdBy', 'name email');

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found'
      });
    }

    if (expense.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Expense has been deleted'
      });
    }

    res.json({
      success: true,
      data: expense
    });
  } catch (error) {
    console.error('Get expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching expense'
    });
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Private (Admin or Creator)
export const updateExpense = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    let expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found'
      });
    }

    if (expense.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Expense has been deleted'
      });
    }

    // Check authorization
    if (req.user.role !== 'admin' && expense.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this expense'
      });
    }

    const {
      title,
      description,
      amount,
      category,
      date,
      notes
    } = req.body;

    // Update fields
    if (title) expense.title = title;
    if (description !== undefined) expense.description = description;
    if (amount) expense.amount = amount;
    if (category) expense.category = category;
    if (date) expense.date = date;
    if (notes !== undefined) expense.notes = notes;

    await expense.save();

    await expense.populate([
      { path: 'paidBy', select: 'name email' },
      { path: 'splitDetails.user', select: 'name email' },
      { path: 'createdBy', select: 'name email' }
    ]);

    res.json({
      success: true,
      data: expense
    });
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating expense'
    });
  }
};

// @desc    Delete expense (soft delete)
// @route   DELETE /api/expenses/:id
// @access  Private (Admin or Creator)
export const deleteExpense = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found'
      });
    }

    // Check authorization
    if (req.user.role !== 'admin' && expense.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this expense'
      });
    }

    // Soft delete
    expense.isDeleted = true;
    expense.deletedAt = new Date();
    await expense.save();

    res.json({
      success: true,
      message: 'Expense deleted successfully'
    });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting expense'
    });
  }
};

// @desc    Get expense statistics
// @route   GET /api/expenses/stats/summary
// @access  Private
export const getExpenseStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const matchStage = { isDeleted: false };
    
    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = new Date(startDate);
      if (endDate) matchStage.date.$lte = new Date(endDate);
    }

    // Total expenses
    const totalExpenses = await Expense.aggregate([
      { $match: matchStage },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    // By category
    const byCategory = await Expense.aggregate([
      { $match: matchStage },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);

    // By payer
    const byPayer = await Expense.aggregate([
      { $match: matchStage },
      { $group: { _id: '$paidBy', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);

    // Daily breakdown for last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyBreakdown = await Expense.aggregate([
      { 
        $match: { 
          ...matchStage,
          date: { $gte: thirtyDaysAgo }
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        total: totalExpenses[0] || { total: 0, count: 0 },
        byCategory,
        byPayer,
        dailyBreakdown
      }
    });
  } catch (error) {
    console.error('Get expense stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching expense statistics'
    });
  }
};

