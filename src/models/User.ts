import bcrypt from 'bcryptjs';
import { Document, Model, Schema, model } from 'mongoose';

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: 'USER' | 'ADMIN';
  isOnline: boolean;
  lastSeenAt?: Date;
  currentLocation?: {
    type: 'Point';
    coordinates: [number, number];
    updatedAt: Date;
  };
}

export interface IUserDocument extends IUser, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

type UserModel = Model<IUserDocument>;

const currentLocationSchema = new Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      validate: {
        validator(value: number[]) {
          return value.length === 2;
        },
        message: 'Coordinates must contain [longitude, latitude]',
      },
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

const userSchema = new Schema<IUserDocument, UserModel>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['USER', 'ADMIN'],
      default: 'USER',
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    currentLocation: {
      type: currentLocationSchema,
      required: false,
      default: undefined,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ currentLocation: '2dsphere' });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function comparePassword(
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = model<IUserDocument, UserModel>('User', userSchema);

export default User;