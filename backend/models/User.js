import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'NeuroCloud Workspace'
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'neurocloud-workspace'
    },
    industry: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'SaaS'
    },
    description: {
      type: String,
      trim: true,
      maxlength: 240,
      default: 'Realtime analytics command center'
    },
    timezone: {
      type: String,
      trim: true,
      default: 'UTC'
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'USD'
    }
  },
  {
    _id: false
  }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: 2,
      maxlength: 80
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address.']
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: 8,
      select: false
    },
    company: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    role: {
      type: String,
      enum: ['admin', 'manager', 'analyst'],
      default: 'analyst'
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: ''
    },
    workspace: {
      type: workspaceSchema,
      default: () => ({})
    },
    lastLoginAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

userSchema.pre('save', async function savePassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
