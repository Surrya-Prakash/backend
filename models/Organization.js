import mongoose from 'mongoose';

const OrganizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide an organization name'],
    unique: true,
    trim: true,
    maxlength: [100, 'Organization name cannot exceed 100 characters'],
  },
  domain: {
    type: String,
    trim: true,
    lowercase: true,
    unique: true,
    sparse: true,
  },
  plan: {
    type: String,
    enum: {
      values: ['free', 'pro', 'enterprise'],
      message: 'Plan must be free, pro, or enterprise',
    },
    default: 'free',
  },
  settings: {
    maxVideoSize: {
      type: Number,
      default: 500 * 1024 * 1024, // 500MB
    },
    maxStorageSize: {
      type: Number,
      default: 5 * 1024 * 1024 * 1024, // 5GB
    },
    allowedVideoFormats: {
      type: [String],
      default: ['video/mp4', 'video/avi', 'video/mov', 'video/mkv'],
    },
  },
  stats: {
    totalVideos: {
      type: Number,
      default: 0,
    },
    totalUsers: {
      type: Number,
      default: 0,
    },
    storageUsed: {
      type: Number,
      default: 0,
    },
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

export default mongoose.model('Organization', OrganizationSchema);
