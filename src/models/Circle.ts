import { Schema, model } from 'mongoose';

const circleSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    type: {
      type: String,
      enum: ['family', 'partner', 'friends', 'team'],
      default: 'family',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

circleSchema.index({ createdBy: 1, updatedAt: -1 });

const Circle = model('Circle', circleSchema);

export default Circle;