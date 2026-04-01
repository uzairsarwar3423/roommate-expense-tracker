import mongoose from 'mongoose';

const settlementSchema = new mongoose.Schema({
  from: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Payer (from) is required']
  },
  to: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Payee (to) is required']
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
  method: {
    type: String,
    enum: ['cash', 'bank_transfer', 'mobile_payment', 'other'],
    default: 'cash'
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now
  },
  notes: {
    type: String,
    default: '',
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  relatedExpenses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Expense'
  }],
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled'],
    default: 'completed'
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
settlementSchema.index({ from: 1, date: -1 });
settlementSchema.index({ to: 1, date: -1 });
settlementSchema.index({ date: -1 });
settlementSchema.index({ from: 1, to: 1 });

// Validate that from and to are different users
settlementSchema.pre('save', function(next) {
  if (this.from.toString() === this.to.toString()) {
    return next(new Error('Sender and receiver cannot be the same person'));
  }
  next();
});

// Get settlement history between two users
settlementSchema.statics.getSettlementsBetweenUsers = async function(userId1, userId2) {
  return await this.find({
    $or: [
      { from: userId1, to: userId2 },
      { from: userId2, to: userId1 }
    ],
    status: 'completed',
    isDeleted: false
  }).sort({ date: -1 });
};

// Calculate total settled amount between two users
settlementSchema.statics.getTotalSettledBetweenUsers = async function(userId1, userId2) {
  const settlements = await this.find({
    $or: [
      { from: userId1, to: userId2 },
      { from: userId2, to: userId1 }
    ],
    status: 'completed',
    isDeleted: false
  });
  
  return settlements.reduce((total, settlement) => {
    if (settlement.from.toString() === userId1.toString()) {
      return total + settlement.amount;
    } else {
      return total - settlement.amount;
    }
  }, 0);
};

const Settlement = mongoose.model('Settlement', settlementSchema);

export default Settlement;

