import { Settlement, Expense, User } from '../models/index.js';
import { settlementValidator, mongoIdValidator } from '../utils/validators.js';
import { validationResult } from 'express-validator';

// @desc    Create new settlement
// @route   POST /api/settlements
// @access  Private
export const createSettlement = async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { from, to, amount, currency, method, date, notes, relatedExpenses } = req.body;

    // Verify both users exist
    const [fromUser, toUser] = await Promise.all([
      User.findById(from),
      User.findById(to)
    ]);

    if (!fromUser) {
      return res.status(404).json({
        success: false,
        message: 'Payer (from) not found'
      });
    }

    if (!toUser) {
      return res.status(404).json({
        success: false,
        message: 'Payee (to) not found'
      });
    }

    // Create settlement
    const settlement = await Settlement.create({
      from,
      to,
      amount,
      currency: currency || 'PKR',
      method: method || 'cash',
      date: date || new Date(),
      notes,
      recordedBy: req.user.id,
      relatedExpenses
    });

    await settlement.populate([
      { path: 'from', select: 'name email' },
      { path: 'to', select: 'name email' },
      { path: 'recordedBy', select: 'name email' }
    ]);

    res.status(201).json({
      success: true,
      data: settlement
    });
  } catch (error) {
    console.error('Create settlement error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating settlement'
    });
  }
};

// @desc    Get all settlements
// @route   GET /api/settlements
// @access  Private
export const getSettlements = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sortBy = 'date',
      sortOrder = 'desc',
      from,
      to,
      startDate,
      endDate
    } = req.query;

    // Build query
    const query = { isDeleted: false, status: 'completed' };

    if (from) query.from = from;
    if (to) query.to = to;
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const settlements = await Settlement.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('from', 'name email')
      .populate('to', 'name email')
      .populate('recordedBy', 'name email');

    const total = await Settlement.countDocuments(query);

    res.json({
      success: true,
      data: settlements,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get settlements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching settlements'
    });
  }
};

// @desc    Get single settlement
// @route   GET /api/settlements/:id
// @access  Private
export const getSettlement = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const settlement = await Settlement.findById(req.params.id)
      .populate('from', 'name email')
      .populate('to', 'name email')
      .populate('recordedBy', 'name email')
      .populate('relatedExpenses', 'title amount');

    if (!settlement) {
      return res.status(404).json({
        success: false,
        message: 'Settlement not found'
      });
    }

    if (settlement.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Settlement has been deleted'
      });
    }

    res.json({
      success: true,
      data: settlement
    });
  } catch (error) {
    console.error('Get settlement error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching settlement'
    });
  }
};

// @desc    Delete settlement (soft delete)
// @route   DELETE /api/settlements/:id
// @access  Private (Admin or Creator)
export const deleteSettlement = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const settlement = await Settlement.findById(req.params.id);

    if (!settlement) {
      return res.status(404).json({
        success: false,
        message: 'Settlement not found'
      });
    }

    // Check authorization
    if (req.user.role !== 'admin' && settlement.recordedBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this settlement'
      });
    }

    // Soft delete
    settlement.isDeleted = true;
    settlement.deletedAt = new Date();
    await settlement.save();

    res.json({
      success: true,
      message: 'Settlement deleted successfully'
    });
  } catch (error) {
    console.error('Delete settlement error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting settlement'
    });
  }
};

// @desc    Get balance between users
// @route   GET /api/settlements/balance/:userId
// @access  Private
export const getBalance = async (req, res) => {
  try {
    const { userId } = req.params;

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get all active users
    const allUsers = await User.find({ isActive: true }).select('_id name email');

    // Get all expenses (non-deleted)
    const expenses = await Expense.find({ isDeleted: false })
      .populate('paidBy', '_id')
      .populate('splitDetails.user', '_id');

    // Get all settlements (non-deleted, completed)
    const settlements = await Settlement.find({ 
      isDeleted: false, 
      status: 'completed' 
    });

    // Calculate balances
    const balances = {};
    
    // Initialize balances
    allUsers.forEach(u => {
      balances[u._id.toString()] = {
        userId: u._id,
        name: u.name,
        email: u.email,
        totalPaid: 0,
        totalOwed: 0,
        netBalance: 0
      };
    });

    // Process expenses
    expenses.forEach(expense => {
      const payerId = expense.paidBy._id.toString();
      const payerShare = expense.splitDetails.find(
        s => s.user._id.toString() === payerId
      )?.share || 0;

      balances[payerId].totalPaid = (balances[payerId].totalPaid || 0) + expense.amount;

      expense.splitDetails.forEach(split => {
        const userIdStr = split.user._id.toString();
        if (userIdStr !== payerId) {
          balances[userIdStr].totalOwed = (balances[userIdStr].totalOwed || 0) + split.share;
        }
      });
    });

    // Process settlements
    settlements.forEach(settlement => {
      const fromId = settlement.from.toString();
      const toId = settlement.to.toString();

      balances[fromId].totalPaid = (balances[fromId].totalPaid || 0) - settlement.amount;
      balances[toId].totalOwed = (balances[toId].totalOwed || 0) - settlement.amount;
    });

    // Calculate net balance
    allUsers.forEach(u => {
      const id = u._id.toString();
      balances[id].netBalance = (balances[id].totalPaid || 0) - (balances[id].totalOwed || 0);
    });

    // Get specific user balance with others
    const userBalances = [];
    
    allUsers.forEach(otherUser => {
      if (otherUser._id.toString() !== userId) {
        const balance = calculateUserBalance(userId, otherUser._id.toString(), expenses, settlements);
        if (balance !== 0) {
          userBalances.push({
            userId: otherUser._id,
            name: otherUser.name,
            email: otherUser.email,
            balance: Math.round(balance * 100) / 100 // Round to 2 decimal places
          });
        }
      }
    });

    res.json({
      success: true,
      data: {
        userId,
        userName: user.name,
        allBalances: Object.values(balances),
        balancesWithOthers: userBalances
      }
    });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error calculating balance'
    });
  }
};

// Helper function to calculate balance between two users
const calculateUserBalance = (userId1, userId2, expenses, settlements) => {
  let balance = 0;

  // Calculate what user1 owes user2 from expenses
  expenses.forEach(expense => {
    if (expense.paidBy._id.toString() === userId2) {
      const splitDetail = expense.splitDetails.find(
        s => s.user._id.toString() === userId1
      );
      if (splitDetail) {
        balance -= splitDetail.share;
      }
    } else if (expense.paidBy._id.toString() === userId1) {
      const splitDetail = expense.splitDetails.find(
        s => s.user._id.toString() === userId2
      );
      if (splitDetail) {
        balance += splitDetail.share;
      }
    }
  });

  // Subtract settlements from user1 to user2
  settlements.forEach(settlement => {
    if (settlement.from.toString() === userId1 && settlement.to.toString() === userId2) {
      balance -= settlement.amount;
    } else if (settlement.from.toString() === userId2 && settlement.to.toString() === userId1) {
      balance += settlement.amount;
    }
  });

  return Math.round(balance * 100) / 100;
};

// @desc    Get settlement history between two users
// @route   GET /api/settlements/history/:userId1/:userId2
// @access  Private
export const getSettlementHistory = async (req, res) => {
  try {
    const { userId1, userId2 } = req.params;

    const history = await Settlement.find({
      $or: [
        { from: userId1, to: userId2 },
        { from: userId2, to: userId1 }
      ],
      isDeleted: false,
      status: 'completed'
    })
      .sort({ date: -1 })
      .populate('from', 'name email')
      .populate('to', 'name email');

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get settlement history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching settlement history'
    });
  }
};

