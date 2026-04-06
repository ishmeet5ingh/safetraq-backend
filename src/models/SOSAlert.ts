import { Schema, model } from 'mongoose';

const sosAlertSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: 'ShareSession',
    },
    status: {
      type: String,
      enum: ['active', 'resolved'],
      default: 'active',
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    latitude: Number,
    longitude: Number,
    triggeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

sosAlertSchema.index({ userId: 1, triggeredAt: -1 });

const SOSAlert = model('SOSAlert', sosAlertSchema);

export default SOSAlert;