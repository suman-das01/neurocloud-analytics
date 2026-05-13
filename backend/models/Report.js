import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    workspaceName: {
      type: String,
      trim: true,
      default: ''
    },
    title: {
      type: String,
      required: [true, 'Report title is required.'],
      trim: true,
      maxlength: 160
    },
    status: {
      type: String,
      enum: ['draft', 'generated', 'archived'],
      default: 'generated'
    },
    generatedBy: {
      type: String,
      enum: ['system', 'ai', 'manual'],
      default: 'system'
    },
    periodStart: {
      type: Date,
      required: true
    },
    periodEnd: {
      type: Date,
      required: true
    },
    summary: {
      type: String,
      trim: true,
      default: ''
    },
    metrics: {
      visitors: { type: Number, default: 0 },
      revenue: { type: Number, default: 0 },
      conversions: { type: Number, default: 0 },
      activeUsers: { type: Number, default: 0 },
      growthPercentage: { type: Number, default: 0 }
    },
    insights: {
      risks: {
        type: [String],
        default: []
      },
      opportunities: {
        type: [String],
        default: []
      },
      recommendations: {
        type: [String],
        default: []
      }
    }
  },
  {
    timestamps: true
  }
);

reportSchema.index({ owner: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;
