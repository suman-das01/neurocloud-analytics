import mongoose from 'mongoose';

const trackingSessionSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    website: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Website',
      required: true,
      index: true
    },
    trackingId: {
      type: String,
      required: true,
      index: true
    },
    visitorId: {
      type: String,
      required: true,
      index: true
    },
    sessionId: {
      type: String,
      required: true,
      index: true
    },
    entryPath: {
      type: String,
      trim: true,
      default: '/'
    },
    exitPath: {
      type: String,
      trim: true,
      default: '/'
    },
    referrer: {
      type: String,
      trim: true,
      default: ''
    },
    source: {
      type: String,
      trim: true,
      default: 'direct'
    },
    deviceType: {
      type: String,
      trim: true,
      default: 'desktop'
    },
    browser: {
      type: String,
      trim: true,
      default: 'Unknown'
    },
    country: {
      type: String,
      trim: true,
      default: 'Unknown'
    },
    pageViews: {
      type: Number,
      default: 0,
      min: 0
    },
    clicks: {
      type: Number,
      default: 0,
      min: 0
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    engaged: {
      type: Boolean,
      default: false
    },
    bounced: {
      type: Boolean,
      default: false
    },
    isActive: {
      type: Boolean,
      default: true
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    endedAt: {
      type: Date
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true
  }
);

trackingSessionSchema.index({ website: 1, sessionId: 1 }, { unique: true });
trackingSessionSchema.index({ owner: 1, lastActivityAt: -1 });
trackingSessionSchema.index({ trackingId: 1, visitorId: 1, startedAt: -1 });

const TrackingSession = mongoose.model('TrackingSession', trackingSessionSchema);

export default TrackingSession;
