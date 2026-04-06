import { Schema, model } from 'mongoose';

const liveLocationPingSchema = new Schema(
  {
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: 'ShareSession',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    accuracy: Number,
    speed: Number,
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  },
);

liveLocationPingSchema.index({ sessionId: 1, createdAt: -1 });

const LiveLocationPing = model('LiveLocationPing', liveLocationPingSchema);

export default LiveLocationPing;