import mongoose from 'mongoose';

const trackingEventSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: ['pageview', 'click', 'heartbeat', 'session_end'],
      required: true
    },
    pageUrl: {
      type: String,
      trim: true,
      default: ''
    },
    path: {
      type: String,
      trim: true,
      default: '/'
    },
    title: {
      type: String,
      trim: true,
      default: ''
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
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    clickTarget: {
      type: String,
      trim: true,
      default: ''
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    occurredAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

trackingEventSchema.index({ owner: 1, type: 1, occurredAt: -1 });
trackingEventSchema.index({ website: 1, type: 1, occurredAt: -1 });
trackingEventSchema.index({ trackingId: 1, sessionId: 1, occurredAt: -1 });

const TrackingEvent = mongoose.model('TrackingEvent', trackingEventSchema);

export default TrackingEvent;
