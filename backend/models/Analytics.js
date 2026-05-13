import mongoose from 'mongoose';

const analyticsSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Analytics name is required.'],
      trim: true,
      maxlength: 120
    },
    workspaceName: {
      type: String,
      trim: true,
      default: ''
    },
    source: {
      type: String,
      required: [true, 'Analytics source is required.'],
      trim: true
    },
    trafficSource: {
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
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
      enum: ['traffic', 'performance', 'cost', 'security', 'engagement']
    },
    visitors: {
      type: Number,
      min: 0,
      default: 0
    },
    activeUsers: {
      type: Number,
      min: 0,
      default: 0
    },
    conversions: {
      type: Number,
      min: 0,
      default: 0
    },
    revenue: {
      type: Number,
      min: 0,
      default: 0
    },
    growthPercentage: {
      type: Number,
      default: 0
    },
    bounceRate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    avgSessionDuration: {
      type: Number,
      min: 0,
      default: 0
    },
    cost: {
      type: Number,
      min: 0,
      default: 0
    },
    status: {
      type: String,
      enum: ['healthy', 'warning', 'critical'],
      default: 'healthy'
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    dateRangeStart: {
      type: Date
    },
    dateRangeEnd: {
      type: Date
    },
    recordedAt: {
      type: Date,
      required: [true, 'Recorded date is required.'],
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

analyticsSchema.index({ owner: 1, recordedAt: -1 });
analyticsSchema.index({ owner: 1, category: 1 });
analyticsSchema.index({ owner: 1, campaignName: 1 });

const Analytics = mongoose.model('Analytics', analyticsSchema);

export default Analytics;
