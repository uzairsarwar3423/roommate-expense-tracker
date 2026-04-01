import { User, Expense, Settlement } from '../models/index.js';

// @desc    Get dashboard overview
// @route   GET /api/dashboard
// @access  Private
export const getDashboard = async (req, res) => {
  try {
    const { period = 'month' } = req.query;

    // Date range based on period
    const now = new Date();
    let startDate;

    switch (period) {
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    // Get active users count
    const activeUsers = await User.countDocuments({ isActive: true });

    // Total expenses in period
    const totalExpenses = await Expense.aggregate([
      { $match: { date: { $gte: startDate }, isDeleted: false } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    // Total settlements in period
    const totalSettlements = await Settlement.aggregate([
      { $match: { date: { $gte: startDate }, isDeleted: false, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    // Expenses by category
    const expensesByCategory = await Expense.aggregate([
      { $match: { date: { $gte: startDate }, isDeleted: false } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);

    // Top spenders
    const topSpenders = await Expense.aggregate([
      { $match: { date: { $gte: startDate }, isDeleted: false } },
      { $group: { _id: '$paidBy', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          userId: '$_id',
          name: '$user.name',
          total: 1,
          count: 1
        }
      }
    ]);

    // Recent expenses
    const recentExpenses = await Expense.find({ isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('paidBy', 'name')
      .select('title amount date category createdAt');

    // Daily spending trend (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyTrend = await Expense.aggregate([
      {
        $match: {
          date: { $gte: thirtyDaysAgo },
          isDeleted: false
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

    // Calculate balances for all active users (All Time)
    const allUsers = await User.find({ isActive: true }).select('_id name');

    // Get all non-deleted expenses
    const allExpenses = await Expense.find({ isDeleted: false });

    // Get all non-deleted completed settlements
    const allSettlements = await Settlement.find({ isDeleted: false, status: 'completed' });

    const userBalances = allUsers.map(user => {
      let totalPaid = 0; // How much they paid for others
      let totalShare = 0; // How much they consumed (their share)

      // Calculate from Expenses
      allExpenses.forEach(expense => {
        // If they paid, add entire amount to totalPaid
        if (expense.paidBy.toString() === user._id.toString()) {
          totalPaid += expense.amount;
        }

        // Find their share in this expense
        const split = expense.splitDetails.find(s => s.user.toString() === user._id.toString());
        if (split) {
          totalShare += split.share;
        }
      });

      // Adjust with Settlements
      allSettlements.forEach(settlement => {
        // If they paid a settlement (giving money), it counts as "paying back" -> technically reduces their debt or increases their "paid" status?
        // Actually, easier way: Net Balance = (Total Paid For Expenses + Settlements Given) - (Total Share of Expenses + Settlements Received)
        // Wait, standard accounting:
        // Asset (Owed to me) = Expenses I Paid - My Share
        // Liability (I owe) = My Share - Expenses I Paid

        // Let's stick to: Net Balance = (Money Out) - (Value Consumed)
        // Money Out = Expenses Paid + Settlements Given
        // Value Consumed = Expense Share + Settlements Received

        if (settlement.from.toString() === user._id.toString()) {
          totalPaid += settlement.amount; // They gave money
        }
        if (settlement.to.toString() === user._id.toString()) {
          totalShare += settlement.amount; // They received money (consumption of value?)
          // Actually, receiving a settlement reduces the amount others owe you.
          // If I paid $100 for dinner (Net +100), and someone pays me $50 (Settlement),
          // My "Money Out" is functionally reduced or normalized?
          // Let's simply track Net Balance properly:
          // Balance = (Expenses Paid + Settlements Given) - (Expenses Share + Settlements Received)
          // If Balance > 0: You are owed money.
          // If Balance < 0: You owe money.
        }
      });

      return {
        userId: user._id,
        name: user.name,
        netBalance: totalPaid - totalShare,
        totalPaid,
        totalShare
      };
    });

    // All-time stats
    const allTimeStats = await Expense.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      data: {
        period,
        activeUsers,
        currentPeriod: {
          totalExpenses: totalExpenses[0]?.total || 0,
          expenseCount: totalExpenses[0]?.count || 0,
          totalSettlements: totalSettlements[0]?.total || 0,
          settlementCount: totalSettlements[0]?.count || 0
        },
        allTime: {
          totalExpenses: allTimeStats[0]?.total || 0,
          expenseCount: allTimeStats[0]?.count || 0
        },
        expensesByCategory,
        topSpenders,
        recentExpenses,
        dailyTrend,
        userBalances
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard data'
    });
  }
};

// @desc    Get reports (daily/weekly/monthly)
// @route   GET /api/dashboard/reports
// @access  Private
export const getReports = async (req, res) => {
  try {
    const { type = 'month', startDate, endDate } = req.query;

    let start, end;
    const now = new Date();

    if (startDate && endDate) {
      start = new Date(startDate);
      end = new Date(endDate);
    } else {
      switch (type) {
        case 'daily':
          start = new Date(now.setHours(0, 0, 0, 0));
          end = new Date();
          break;
        case 'weekly':
          start = new Date(now.setDate(now.getDate() - 7));
          end = new Date();
          break;
        case 'monthly':
          start = new Date(now.setMonth(now.getMonth() - 1));
          end = new Date();
          break;
        default:
          start = new Date(now.setMonth(now.getMonth() - 1));
          end = new Date();
      }
    }

    // Get all active users
    const users = await User.find({ isActive: true }).select('_id name email');

    // Expenses in range
    const expenses = await Expense.find({
      date: { $gte: start, $lte: end },
      isDeleted: false
    }).populate('paidBy', 'name');

    // Settlements in range
    const settlements = await Settlement.find({
      date: { $gte: start, $lte: end },
      isDeleted: false,
      status: 'completed'
    });

    // Calculate balances for each user
    const userBalances = users.map(user => {
      let totalPaid = 0;
      let totalOwed = 0;
      let paidCount = 0;
      let owedCount = 0;

      expenses.forEach(expense => {
        if (expense.paidBy._id.toString() === user._id.toString()) {
          totalPaid += expense.amount;
          paidCount++;
        }

        const splitDetail = expense.splitDetails.find(
          s => s.user.toString() === user._id.toString()
        );
        if (splitDetail) {
          totalOwed += splitDetail.share;
          owedCount++;
        }
      });

      settlements.forEach(settlement => {
        if (settlement.from.toString() === user._id.toString()) {
          totalPaid -= settlement.amount;
        }
        if (settlement.to.toString() === user._id.toString()) {
          totalOwed -= settlement.amount;
        }
      });

      return {
        userId: user._id,
        name: user.name,
        totalPaid,
        paidCount,
        totalOwed,
        owedCount,
        netBalance: Math.round((totalPaid - totalOwed) * 100) / 100
      };
    });

    // Group by category
    const categoryBreakdown = {};
    expenses.forEach(expense => {
      if (!categoryBreakdown[expense.category]) {
        categoryBreakdown[expense.category] = { total: 0, count: 0, expenses: [] };
      }
      categoryBreakdown[expense.category].total += expense.amount;
      categoryBreakdown[expense.category].count++;
      categoryBreakdown[expense.category].expenses.push({
        id: expense._id,
        title: expense.title,
        amount: expense.amount,
        date: expense.date,
        paidBy: expense.paidBy.name
      });
    });

    // Daily breakdown
    const dailyBreakdown = {};
    expenses.forEach(expense => {
      const dateKey = expense.date.toISOString().split('T')[0];
      if (!dailyBreakdown[dateKey]) {
        dailyBreakdown[dateKey] = { total: 0, count: 0 };
      }
      dailyBreakdown[dateKey].total += expense.amount;
      dailyBreakdown[dateKey].count++;
    });

    // Settlement summary
    const settlementSummary = {
      total: settlements.reduce((sum, s) => sum + s.amount, 0),
      count: settlements.length,
      byMethod: {}
    };
    settlements.forEach(s => {
      if (!settlementSummary.byMethod[s.method]) {
        settlementSummary.byMethod[s.method] = { total: 0, count: 0 };
      }
      settlementSummary.byMethod[s.method].total += s.amount;
      settlementSummary.byMethod[s.method].count++;
    });

    res.json({
      success: true,
      data: {
        period: { type, startDate: start, endDate: end },
        summary: {
          totalExpenses: expenses.reduce((sum, e) => sum + e.amount, 0),
          expenseCount: expenses.length,
          totalSettlements: settlementSummary.total,
          settlementCount: settlementSummary.count
        },
        userBalances,
        categoryBreakdown,
        dailyBreakdown,
        settlementSummary,
        recentExpenses: expenses.slice(0, 10)
      }
    });
  } catch (error) {
    console.error('Reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error generating reports'
    });
  }
};

// @desc    Get settlement suggestions (who should pay whom)
// @route   GET /api/dashboard/settlements/suggestions
// @access  Private
export const getSettlementSuggestions = async (req, res) => {
  try {
    // Get all active users
    const users = await User.find({ isActive: true }).select('_id name email');

    // Get all expenses and settlements
    const [expenses, settlements] = await Promise.all([
      Expense.find({ isDeleted: false }).populate('paidBy', '_id name').populate('splitDetails.user', '_id'),
      Settlement.find({ isDeleted: false, status: 'completed' })
    ]);

    // Calculate net balance for each user
    const balances = {};
    users.forEach(user => {
      balances[user._id.toString()] = {
        userId: user._id,
        name: user.name,
        totalPaid: 0,
        totalOwed: 0,
        netBalance: 0
      };
    });

    // Process expenses
    expenses.forEach(expense => {
      const payerId = expense.paidBy._id.toString();
      balances[payerId].totalPaid += expense.amount;

      expense.splitDetails.forEach(split => {
        const userId = split.user._id.toString();
        balances[userId].totalOwed += split.share;
      });
    });

    // Process settlements
    settlements.forEach(settlement => {
      const fromId = settlement.from.toString();
      const toId = settlement.to.toString();

      balances[fromId].totalPaid -= settlement.amount;
      balances[toId].totalOwed -= settlement.amount;
    });

    // Calculate net balance
    users.forEach(user => {
      const id = user._id.toString();
      balances[id].netBalance = Math.round((balances[id].totalPaid - balances[id].totalOwed) * 100) / 100;
    });

    // Generate settlement suggestions using simplified debt simplification
    const suggestions = simplifyDebts(Object.values(balances));

    res.json({
      success: true,
      data: {
        balances: Object.values(balances),
        suggestions
      }
    });
  } catch (error) {
    console.error('Settlement suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error generating settlement suggestions'
    });
  }
};

// Helper function to simplify debts (greedy algorithm)
const simplifyDebts = (balances) => {
  const suggestions = [];

  // Separate creditors and debtors
  let creditors = balances.filter(b => b.netBalance > 0.01)
    .map(b => ({ ...b }))
    .sort((a, b) => b.netBalance - a.netBalance);

  let debtors = balances.filter(b => b.netBalance < -0.01)
    .map(b => ({ ...b }))
    .sort((a, b) => a.netBalance - b.netBalance); // Most negative first

  while (creditors.length > 0 && debtors.length > 0) {
    const creditor = creditors[0];
    const debtor = debtors[0];

    // Calculate settlement amount (minimum of creditor's positive and debtor's negative)
    const amount = Math.min(creditor.netBalance, Math.abs(debtor.netBalance));

    if (amount > 0.01) {
      suggestions.push({
        from: debtor.userId,
        fromName: debtor.name,
        to: creditor.userId,
        toName: creditor.name,
        amount: Math.round(amount * 100) / 100
      });
    }

    // Update balances
    creditor.netBalance = Math.round((creditor.netBalance - amount) * 100) / 100;
    debtor.netBalance = Math.round((debtor.netBalance + amount) * 100) / 100;

    // Remove settled users from lists
    if (Math.abs(creditor.netBalance) < 0.01) {
      creditors.shift();
    } else {
      creditors[0] = creditor;
    }

    if (Math.abs(debtor.netBalance) < 0.01) {
      debtors.shift();
    } else {
      debtors[0] = debtor;
    }
  }

  return suggestions;
};

