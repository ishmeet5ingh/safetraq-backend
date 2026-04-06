import User, { IUserDocument } from '../../models/User';
import generateToken from '../../utils/generateToken';

export interface RegisterDto {
  name: string;
  email: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResult {
  user: IUserDocument;
  token: string;
}

type ServiceError = Error & {
  statusCode?: number;
};

const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

class AuthService {
  async register(payload: RegisterDto): Promise<AuthResult> {
    const { name, email, password } = payload;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });

    if (existingUser) {
      throw createServiceError('User already exists with this email', 409);
    }

    const createdUser = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: password.trim(),
    });

    const safeUser = await User.findById(createdUser._id).select('-password');

    if (!safeUser) {
      throw createServiceError('Unable to create user', 500);
    }

    const token = generateToken({
      userId: safeUser._id,
      email: safeUser.email,
    });

    return {
      user: safeUser,
      token,
    };
  }

  async login(payload: LoginDto): Promise<AuthResult> {
    const { email, password } = payload;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user) {
      throw createServiceError('Invalid email or password', 401);
    }

    const isPasswordValid = await user.comparePassword(password.trim());

    if (!isPasswordValid) {
      throw createServiceError('Invalid email or password', 401);
    }

    user.lastSeenAt = new Date();
    await user.save();

    const safeUser = await User.findById(user._id).select('-password');

    if (!safeUser) {
      throw createServiceError('User not found after login', 404);
    }

    const token = generateToken({
      userId: safeUser._id,
      email: safeUser.email,
    });

    return {
      user: safeUser,
      token,
    };
  }
}

export default new AuthService();