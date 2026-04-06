import { Schema, model } from 'mongoose';

const shareSessionSchema = new Schema(
  {
    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    circleId: {
      type: Schema.Types.ObjectId,
      ref: 'Circle',
      required: false,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    viewerUserIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: ['active', 'paused', 'ended', 'expired'],
      default: 'active',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
    },
    endedAt: {
      type: Date,
    },
    latestLocation: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      speed: Number,
      updatedAt: Date,
    },
  },
  {
    timestamps: true,
  },
);

shareSessionSchema.index({ ownerUserId: 1, status: 1, updatedAt: -1 });
shareSessionSchema.index({ circleId: 1, status: 1 });

const ShareSession = model('ShareSession', shareSessionSchema);

export default ShareSession;