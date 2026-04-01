import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Expense title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    default: '',
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be greater than 0']
  },
  currency: {
    type: String,
    default: 'PKR',
    enum: ['PKR', 'USD', 'EUR', 'GBP']
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Payer is required']
  },
  splitMethod: {
    type: String,
    enum: ['equal', 'custom', 'percentage'],
    default: 'equal'
  },
  splitDetails: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    share: {
      type: Number,
      required: true,
      min: 0
    },
    shareType: {
      type: String,
      enum: ['amount', 'percentage'],
      default: 'amount'
    },
    isPaid: {
      type: Boolean,
      default: false
    },
    paidAt: {
      type: Date
    }
  }],
  category: {
    type: String,
    enum: [
      'food',
      'groceries',
      'rent',
      'utilities',
      'internet',
      'cleaning',
      'supplies',
      'entertainment',
      'transportation',
      'other'
    ],
    default: 'other'
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now
  },
  receipts: [{
    type: String,
    url: String
  }],
  notes: {
    type: String,
    default: '',
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isSettled: {
    type: Boolean,
    default: false
  },
  settledAt: {
    type: Date
  },
  status: {
    type: String,
    enum: ['pending', 'partial', 'settled'],
    default: 'pending'
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for performance
expenseSchema.index({ paidBy: 1, date: -1 });
expenseSchema.index({ createdBy: 1, date: -1 });
expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1 });

// Pre-save validation for custom split
expenseSchema.pre('save', function(next) {
  if (this.splitMethod === 'custom' || this.splitMethod === 'percentage') {
    const totalShare = this.splitDetails.reduce((sum, detail) => {
      return sum + (detail.shareType === 'percentage' ? detail.share : 0);
    }, 0);
    
    if (totalShare !== 100 && this.splitMethod === 'percentage') {
      return next(new Error('Percentage split must total 100%'));
    }
  }
  next();
});

// Virtual to calculate each person's share
expenseSchema.methods.calculateShares = function() {
  if (this.splitMethod === 'equal') {
    const perPerson = this.amount / this.splitDetails.length;
    return this.splitDetails.map(detail => ({
      user: detail.user,
      share: parseFloat(perPerson.toFixed(2))
    }));
  }
  return this.splitDetails.map(detail => ({
    user: detail.user,
    share: detail.shareType === 'percentage' 
      ? parseFloat((this.amount * detail.share / 100).toFixed(2))
      : detail.share
  }));
};

// Mark as settled
expenseSchema.methods.markAsSettled = function() {
  this.isSettled = true;
  this.settledAt = new Date();
  this.status = 'settled';
  return this.save();
};

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;

