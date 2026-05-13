import mongoose from 'mongoose';

const revenueSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Revenue title is required.'],
      trim: true,
      maxlength: 120
    },
    workspaceName: {
      type: String,
      trim: true,
      default: ''
    },
    campaignName: {
      type: String,
      trim: true,
      maxlength: 140,
      default: ''
    },
    source: {
      type: String,
      trim: true,
      enum: ['subscription', 'ads', 'services', 'marketplace', 'other'],
      default: 'other'
    },
    amount: {
      type: Number,
      required: [true, 'Revenue amount is required.'],
      min: 0
    },
    expenses: {
      type: Number,
      min: 0,
      default: 0
    },
    profit: {
      type: Number,
      min: 0,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true
    },
    growthRate: {
      type: Number,
      default: 0
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    periodStart: {
      type: Date,
      required: [true, 'Revenue period start date is required.']
    },
    periodEnd: {
      type: Date,
      required: [true, 'Revenue period end date is required.']
    }
  },
  {
    timestamps: true
  }
);

revenueSchema.pre('validate', function setProfit(next) {
  this.profit = Number(this.amount || 0) - Number(this.expenses || 0);
  next();
});

revenueSchema.index({ owner: 1, periodStart: -1 });
revenueSchema.index({ owner: 1, campaignName: 1 });

const Revenue = mongoose.model('Revenue', revenueSchema);

export default Revenue;
