import Circle from '../../models/Circle';
import CircleMember from '../../models/CircleMember';
import LiveLocationPing from '../../models/LiveLocationPing';
import ShareSession from '../../models/ShareSession';
import User from '../../models/User';
import { ApiError } from '../../utils/ApiError';

class SessionService {
  async ensureSessionAccess(sessionId: string, userId: string) {
    const session = await ShareSession.findById(sessionId).lean();

    if (!session) {
      throw ApiError.notFound('Session not found');
    }

    if (String(session.ownerUserId) === userId) {
      return session;
    }

    if (session.circleId) {
      const membership = await CircleMember.findOne({
        circleId: session.circleId,
        userId,
        status: 'active',
      }).lean();

      if (membership) {
        return session;
      }
    }

    if ((session.viewerUserIds || []).map(String).includes(userId)) {
      return session;
    }

    throw ApiError.forbidden('You do not have access to this session');
  }

  async buildSessionResponse(sessionId: string) {
    const session = await ShareSession.findById(sessionId).lean();

    if (!session) {
      throw ApiError.notFound('Session not found');
    }

    const circle = session.circleId ? await Circle.findById(session.circleId).lean() : null;

    return {
      ...session,
      circle: circle
        ? {
            _id: String(circle._id),
            name: circle.name,
            type: circle.type,
          }
        : undefined,
    };
  }

  async startSession(payload: {
    userId: string;
    title: string;
    circleId?: string;
    durationMinutes?: number;
  }) {
    const existing = await ShareSession.findOne({
      ownerUserId: payload.userId,
      status: { $in: ['active', 'paused'] },
    });

    if (existing) {
      throw ApiError.conflict('Stop your current active session before starting a new one');
    }

    if (payload.circleId) {
      const membership = await CircleMember.findOne({
        circleId: payload.circleId,
        userId: payload.userId,
        status: 'active',
      });

      if (!membership) {
        throw ApiError.forbidden('You do not have access to this circle');
      }
    }

    const expiresAt =
      payload.durationMinutes && payload.durationMinutes > 0
        ? new Date(Date.now() + payload.durationMinutes * 60 * 1000)
        : undefined;

    const session = await ShareSession.create({
      ownerUserId: payload.userId,
      circleId: payload.circleId,
      title: payload.title.trim(),
      viewerUserIds: [],
      status: 'active',
      startedAt: new Date(),
      expiresAt,
    });

    return this.buildSessionResponse(String(session._id));
  }

  async getActiveSessionForUser(userId: string) {
    const ownActive = await ShareSession.findOne({
      ownerUserId: userId,
      status: { $in: ['active', 'paused'] },
    })
      .sort({ createdAt: -1 })
      .lean();

    if (ownActive) {
      return this.buildSessionResponse(String(ownActive._id));
    }

    const memberships = await CircleMember.find({
      userId,
      status: 'active',
    }).lean();

    const circleIds = memberships.map((item) => item.circleId);

    const memberActive = await ShareSession.findOne({
      circleId: { $in: circleIds },
      status: { $in: ['active', 'paused'] },
    })
      .sort({ createdAt: -1 })
      .lean();

    return memberActive ? this.buildSessionResponse(String(memberActive._id)) : null;
  }

  async getSessionById(sessionId: string, userId: string) {
    await this.ensureSessionAccess(sessionId, userId);
    return this.buildSessionResponse(sessionId);
  }

  async updateSessionStatus(
    sessionId: string,
    userId: string,
    status: 'active' | 'paused' | 'ended',
  ) {
    const session = await ShareSession.findById(sessionId);

    if (!session) {
      throw ApiError.notFound('Session not found');
    }

    if (String(session.ownerUserId) !== userId) {
      throw ApiError.forbidden('Only the owner can update this session');
    }

    session.status = status;

    if (status === 'ended') {
      session.endedAt = new Date();
    }

    await session.save();

    return this.buildSessionResponse(sessionId);
  }

  async saveSessionLocation(payload: {
    sessionId: string;
    userId: string;
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
  }) {
    const session = await ShareSession.findById(payload.sessionId);

    if (!session) {
      throw ApiError.notFound('Session not found');
    }

    await this.ensureSessionAccess(payload.sessionId, payload.userId);

    if (session.status !== 'active') {
      throw ApiError.conflict('Only active sessions can publish location');
    }

    const updatedAt = new Date();

    if (String(session.ownerUserId) === payload.userId) {
      session.latestLocation = {
        latitude: payload.latitude,
        longitude: payload.longitude,
        accuracy: payload.accuracy,
        speed: payload.speed,
        updatedAt,
      };

      await session.save();
    }

    await LiveLocationPing.create({
      sessionId: session._id,
      userId: payload.userId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      accuracy: payload.accuracy,
      speed: payload.speed,
      createdAt: updatedAt,
    });

    await User.findByIdAndUpdate(payload.userId, {
      $set: {
        currentLocation: {
          type: 'Point',
          coordinates: [payload.longitude, payload.latitude],
          updatedAt,
        },
        isOnline: true,
        lastSeenAt: updatedAt,
      },
    });

    return {
      sessionId: payload.sessionId,
      userId: payload.userId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      accuracy: payload.accuracy,
      speed: payload.speed,
      updatedAt: updatedAt.toISOString(),
    };
  }
}

export default new SessionService();
