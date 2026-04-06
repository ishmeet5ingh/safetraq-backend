import { UserRole } from '../auth/auth.types';

export interface CoordinatesDto {
  latitude: number;
  longitude: number;
}

export interface PublicLocation {
  latitude: number;
  longitude: number;
  updatedAt: string | null;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  onlineStatus: boolean;
  currentLocation: PublicLocation | null;
}

export interface LiveUsersQueryDto {
  lat?: number;
  lng?: number;
  radiusKm?: number;
}