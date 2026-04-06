import User, { IUserDocument } from '../../models/User';

export interface UpdateCurrentLocationDto {
  latitude: number;
  longitude: number;
}

export interface GetLiveUsersQueryDto {
  excludeUserId?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
}

type ServiceError = Error & {
  statusCode?: number;
};

const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

class UserService {
  async getProfile(userId: string): Promise<IUserDocument> {
    const user = await User.findById(userId).select('-password');

    if (!user) {
      throw createServiceError('User not found', 404);
    }

    return user;
  }

  async updateCurrentLocation(
    userId: string,
    payload: UpdateCurrentLocationDto,
  ): Promise<IUserDocument> {
    const { latitude, longitude } = payload;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          currentLocation: {
            type: 'Point',
            coordinates: [longitude, latitude],
            updatedAt: new Date(),
          },
          isOnline: true,
          lastSeenAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      },
    ).select('-password');

    if (!updatedUser) {
      throw createServiceError('User not found', 404);
    }

    return updatedUser;
  }

  async getLiveUsers(queryDto: GetLiveUsersQueryDto = {}): Promise<IUserDocument[]> {
    const { excludeUserId, latitude, longitude, radiusKm = 5 } = queryDto;

    const query: Record<string, any> = {
      isOnline: true,
      'currentLocation.coordinates.0': { $exists: true },
      'currentLocation.coordinates.1': { $exists: true },
    };

    if (excludeUserId) {
      query._id = { $ne: excludeUserId };
    }

    if (typeof latitude === 'number' && typeof longitude === 'number') {
      query.currentLocation = {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: radiusKm * 1000,
        },
      };
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ 'currentLocation.updatedAt': -1 });

    return users;
  }

  async setOnlineStatus(userId: string, isOnline: boolean): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $set: {
        isOnline,
        lastSeenAt: new Date(),
      },
    });
  }
}

export default new UserService();