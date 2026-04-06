import { Schema, model } from 'mongoose';

const circleMemberSchema = new Schema(
  {
    circleId: {
      type: Schema.Types.ObjectId,
      ref: 'Circle',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    invitedEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'declined'],
      default: 'pending',
    },
    joinedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

circleMemberSchema.index({ circleId: 1, userId: 1 }, { unique: true, sparse: true });
circleMemberSchema.index({ circleId: 1, invitedEmail: 1 });

const CircleMember = model('CircleMember', circleMemberSchema);

export default CircleMember;