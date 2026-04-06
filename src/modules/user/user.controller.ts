import { NextFunction, Request, Response } from 'express';
import userService from './user.service';

type AuthenticatedRequest = Request & {
  userId?: string;
};

const parseNumber = (value: unknown): number | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : undefined;
};

class UserController {
  getProfile = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = await userService.getProfile(req.userId as string);

      res.status(200).json({
        success: true,
        message: 'Profile fetched successfully',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  updateCurrentLocation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { latitude, longitude } = req.body as {
        latitude: number;
        longitude: number;
      };

      const user = await userService.updateCurrentLocation(req.userId as string, {
        latitude,
        longitude,
      });

      res.status(200).json({
        success: true,
        message: 'Location updated successfully',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  getLiveUsers = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const latitude = parseNumber(req.query.latitude);
      const longitude = parseNumber(req.query.longitude);
      const radiusKm = parseNumber(req.query.radiusKm);

      const users = await userService.getLiveUsers({
        excludeUserId: req.userId,
        latitude,
        longitude,
        radiusKm,
      });

      res.status(200).json({
        success: true,
        message: 'Live users fetched successfully',
        data: users,
      });
    } catch (error) {
      next(error);
    }
  };
}

export default new UserController();