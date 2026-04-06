import jwt, { SignOptions } from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../config/env';

interface GenerateTokenPayload {
  userId: string | Types.ObjectId;
  email: string;
}

const generateToken = ({ userId, email }: GenerateTokenPayload): string => {
  return jwt.sign(
    {
      userId: userId.toString(),
      email,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
    } as SignOptions,
  );
};

export default generateToken;