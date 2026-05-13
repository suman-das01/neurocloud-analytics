import mongoose from 'mongoose';

const websiteSchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: [true, 'Website name is required.'],
      trim: true,
      maxlength: 120
    },
    domain: {
      type: String,
      required: [true, 'Website domain is required.'],
      trim: true,
      lowercase: true,
      maxlength: 255
    },
    trackingId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    scriptVersion: {
      type: String,
      default: '1.0.0'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastSeenAt: {
      type: Date
    },
    lastEventAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

websiteSchema.index({ owner: 1, domain: 1 }, { unique: true });

const Website = mongoose.model('Website', websiteSchema);

export default Website;
