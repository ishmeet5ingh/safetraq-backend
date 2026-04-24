import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import userService from '../modules/user/user.service';
import sessionService from '../modules/session/session.service';
import User from '../models/User';
import {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from '../types/socket';

type JwtPayload = {
  userId: string;
  email: string;
};

let io: Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

const extractToken = (socket: Socket): string | null => {
  const authToken = socket.handshake.auth.token as string | undefined;
  const headerToken = socket.handshake.headers.authorization as string | undefined;
  const rawToken = authToken || headerToken;

  if (!rawToken) {
    return null;
  }

  return rawToken.startsWith('Bearer ') ? rawToken.slice(7) : rawToken;
};

export const initializeSocket = (
  httpServer: HttpServer,
): Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData> => {
  io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(
    httpServer,
    {
      cors: {
        origin: env.CLIENT_URL ? [env.CLIENT_URL] : true,
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    },
  );

  io.use((socket, next) => {
    try {
      const token = extractToken(socket);

      if (!token) {
        return next(new Error('Socket token missing'));
      }

      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      socket.data.userId = decoded.userId;

      next();
    } catch (_error) {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', async (socket) => {
    const { userId } = socket.data;

    await userService.setOnlineStatus(userId, true);
    socket.join(`user:${userId}`);

    socket.emit('tracking:connected', {
      userId,
      message: 'Socket connected successfully',
    });

    io.emit('tracking:user-status-changed', {
      userId,
      isOnline: true,
      lastSeenAt: new Date().toISOString(),
    });

    socket.on('tracking:update-location', async (payload) => {
      try {
        const updatedUser = await userService.updateCurrentLocation(userId, payload);

        const longitude = updatedUser.currentLocation!.coordinates[0];
        const latitude = updatedUser.currentLocation!.coordinates[1];

        io.emit('tracking:user-location-updated', {
          userId: updatedUser._id.toString(),
          name: updatedUser.name,
          email: updatedUser.email,
          latitude,
          longitude,
          updatedAt: updatedUser.currentLocation!.updatedAt.toISOString(),
          isOnline: updatedUser.isOnline,
        });
      } catch (error) {
        socket.emit('tracking:error', {
          message: error instanceof Error ? error.message : 'Location update failed',
        });
      }
    });

    socket.on('session:join', async ({ sessionId }) => {
      try {
        const session = await sessionService.ensureSessionAccess(sessionId, userId);
        socket.join(`session:${sessionId}`);

        if (session.circleId) {
          socket.join(`circle:${String(session.circleId)}`);
        }

        socket.emit('session:joined', {
          sessionId,
          message: 'Joined session successfully',
        });
      } catch (error) {
        socket.emit('app:error', {
          message: error instanceof Error ? error.message : 'Unable to join session',
        });
      }
    });

    socket.on('session:leave', async ({ sessionId }) => {
      socket.leave(`session:${sessionId}`);

      try {
        const session = await (await import('../models/ShareSession')).default
          .findById(sessionId)
          .select('circleId')
          .lean<any>();

        if (session?.circleId) {
          socket.leave(`circle:${String(session.circleId)}`);
        }
      } catch (_error) {}

      socket.emit('session:left', {
        sessionId,
        message: 'Left session successfully',
      });
    });

    socket.on('session:location:update', async (payload) => {
      try {
        const result = await sessionService.saveSessionLocation({
          sessionId: payload.sessionId,
          userId,
          latitude: payload.latitude,
          longitude: payload.longitude,
          accuracy: payload.accuracy,
          speed: payload.speed,
        });

        const user = await User.findById(userId).lean<any>();
        const sessionDoc = await (await import('../models/ShareSession')).default
          .findById(payload.sessionId)
          .select('circleId')
          .lean<any>();

        const circleId = sessionDoc?.circleId ? String(sessionDoc.circleId) : undefined;
        const broadcast = {
          ...result,
          circleId,
          name: user?.name,
          email: user?.email,
        };

        if (circleId) {
          io
            .to(`session:${payload.sessionId}`)
            .to(`circle:${circleId}`)
            .emit('session:location:broadcast', broadcast);
        } else {
          io.to(`session:${payload.sessionId}`).emit('session:location:broadcast', broadcast);
        }
      } catch (error) {
        socket.emit('app:error', {
          message: error instanceof Error ? error.message : 'Unable to update session location',
        });
      }
    });

    socket.on('disconnect', async () => {
      await userService.setOnlineStatus(userId, false);

      io.emit('tracking:user-status-changed', {
        userId,
        isOnline: false,
        lastSeenAt: new Date().toISOString(),
      });
    });
  });

  return io;
};

export const getIo = (): typeof io => {
  if (!io) {
    throw new Error('Socket.IO is not initialized');
  }

  return io;
};
