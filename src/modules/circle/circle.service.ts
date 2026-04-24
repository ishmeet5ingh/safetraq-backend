import Circle from '../../models/Circle';
import CircleMember from '../../models/CircleMember';
import LiveLocationPing from '../../models/LiveLocationPing';
import User from '../../models/User';

class CircleService {
  async buildCircleResponse(circleId: string) {
    const circle = await Circle.findById(circleId).lean<any>();

    if (!circle) {
      throw new Error('Circle not found');
    }

    const members = await CircleMember.find({ circleId: circle._id })
      .populate('userId', 'name email')
      .lean<any[]>();

    return {
      ...circle,
      memberCount: members.length,
      members: members.map((member) => ({
        _id: String(member._id),
        userId: member.userId?._id ? String(member.userId._id) : undefined,
        invitedEmail: member.invitedEmail,
        name: member.userId?.name || member.invitedEmail || 'Pending member',
        email: member.userId?.email || member.invitedEmail || '',
        role: member.role,
        status: member.status,
        joinedAt: member.joinedAt,
      })),
    };
  }

  async ensureCircleAccess(circleId: string, userId: string) {
    const membership = await CircleMember.findOne({
      circleId,
      userId,
      status: 'active',
    }).lean<any>();

    if (!membership) {
      throw new Error('You do not have access to this circle');
    }

    return membership;
  }

  async createCircle(payload: {
    userId: string;
    name: string;
    type?: 'family' | 'partner' | 'friends' | 'team';
    description?: string;
  }) {
    const circle = await Circle.create({
      name: payload.name.trim(),
      type: payload.type || 'family',
      description: payload.description?.trim(),
      createdBy: payload.userId,
    });

    await CircleMember.create({
      circleId: circle._id,
      userId: payload.userId,
      role: 'admin',
      status: 'active',
      joinedAt: new Date(),
    });

    return this.buildCircleResponse(String(circle._id));
  }

  async getCirclesForUser(userId: string) {
    const memberships = await CircleMember.find({
      userId,
      status: 'active',
    }).lean<any[]>();

    const circleIds = memberships.map((item) => item.circleId);

    const circles = await Circle.find({
      _id: { $in: circleIds },
    })
      .sort({ updatedAt: -1 })
      .lean<any[]>();

    return Promise.all(circles.map((circle) => this.buildCircleResponse(String(circle._id))));
  }

  async getCircleById(circleId: string, userId: string) {
    await this.ensureCircleAccess(circleId, userId);
    return this.buildCircleResponse(circleId);
  }

  async inviteMember(payload: {
    circleId: string;
    actorUserId: string;
    email: string;
    role?: 'admin' | 'member';
  }) {
    const actorMembership = await this.ensureCircleAccess(payload.circleId, payload.actorUserId);

    if (actorMembership.role !== 'admin') {
      throw new Error('Only admins can invite members');
    }

    const normalizedEmail = payload.email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail }).lean<any>();

    if (existingUser) {
      const existingMembership = await CircleMember.findOne({
        circleId: payload.circleId,
        userId: existingUser._id,
      }).lean<any>();

      if (existingMembership) {
        throw new Error('This user is already invited or already a member');
      }

      await CircleMember.create({
        circleId: payload.circleId,
        userId: existingUser._id,
        invitedEmail: existingUser.email,
        role: payload.role || 'member',
        status: 'pending',
      });
    } else {
      const existingPending = await CircleMember.findOne({
        circleId: payload.circleId,
        invitedEmail: normalizedEmail,
      }).lean<any>();

      if (existingPending) {
        throw new Error('This email is already invited');
      }

      await CircleMember.create({
        circleId: payload.circleId,
        invitedEmail: normalizedEmail,
        role: payload.role || 'member',
        status: 'pending',
      });
    }

    return this.buildCircleResponse(payload.circleId);
  }

  async getPendingInvites(userId: string) {
    const user = await User.findById(userId).lean<any>();

    if (!user) {
      throw new Error('User not found');
    }

    const invites = await CircleMember.find({
      status: 'pending',
      $or: [{ userId: user._id }, { invitedEmail: user.email.toLowerCase() }],
    })
      .populate('circleId')
      .lean<any[]>();

    return invites.map((invite) => ({
      _id: String(invite._id),
      circleId: invite.circleId?._id ? String(invite.circleId._id) : '',
      circleName: invite.circleId?.name || 'Unknown Circle',
      circleType: invite.circleId?.type || 'family',
      invitedEmail: invite.invitedEmail,
      role: invite.role,
      status: invite.status,
      createdAt: invite.createdAt,
    }));
  }

  async acceptInvite(inviteId: string, userId: string) {
    const user = await User.findById(userId).lean<any>();

    if (!user) {
      throw new Error('User not found');
    }

    const invite = await CircleMember.findById(inviteId);

    if (!invite) {
      throw new Error('Invite not found');
    }

    const emailMatches =
      invite.invitedEmail && invite.invitedEmail.toLowerCase() === user.email.toLowerCase();

    const userMatches = invite.userId && String(invite.userId) === String(user._id);

    if (!emailMatches && !userMatches) {
      throw new Error('You are not allowed to accept this invite');
    }

    invite.userId = user._id;
    invite.invitedEmail = user.email.toLowerCase();
    invite.status = 'active';
    invite.joinedAt = new Date();

    await invite.save();

    return this.buildCircleResponse(String(invite.circleId));
  }

  async declineInvite(inviteId: string, userId: string) {
    const user = await User.findById(userId).lean<any>();

    if (!user) {
      throw new Error('User not found');
    }

    const invite = await CircleMember.findById(inviteId);

    if (!invite) {
      throw new Error('Invite not found');
    }

    const emailMatches =
      invite.invitedEmail && invite.invitedEmail.toLowerCase() === user.email.toLowerCase();

    const userMatches = invite.userId && String(invite.userId) === String(user._id);

    if (!emailMatches && !userMatches) {
      throw new Error('You are not allowed to decline this invite');
    }

    invite.status = 'declined';
    await invite.save();

    return {
      success: true,
    };
  }

  async getActiveSharers(circleId: string, userId: string) {
    await this.ensureCircleAccess(circleId, userId);

    const ShareSession = (await import('../../models/ShareSession')).default;
    const freshnessCutoff = new Date(Date.now() - 60 * 1000);

    const sessions = await ShareSession.find({
      circleId,
      status: 'active',
    })
      .select('_id title ownerUserId circleId')
      .lean<any[]>();

    if (!sessions.length) {
      return [];
    }

    const sessionIds = sessions.map((session) => session._id);
    const sessionMap = new Map(
      sessions.map((session) => [String(session._id), session]),
    );

    const latestPings = await LiveLocationPing.aggregate([
      {
        $match: {
          sessionId: { $in: sessionIds },
          createdAt: { $gte: freshnessCutoff },
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
      {
        $group: {
          _id: '$userId',
          sessionId: { $first: '$sessionId' },
          latitude: { $first: '$latitude' },
          longitude: { $first: '$longitude' },
          accuracy: { $first: '$accuracy' },
          speed: { $first: '$speed' },
          updatedAt: { $first: '$createdAt' },
        },
      },
    ]);

    const userIds = latestPings.map((item) => item._id);

    const users = await User.find({
      _id: { $in: userIds },
    })
      .select('name email')
      .lean<any[]>();

    const userMap = new Map(users.map((user) => [String(user._id), user]));

    return latestPings.map((ping) => {
      const participant = userMap.get(String(ping._id));
      const session = sessionMap.get(String(ping.sessionId));

      return {
        sessionId: String(ping.sessionId),
        userId: String(ping._id),
        circleId,
        title: session?.title || 'Live session',
        name: participant?.name || 'Unknown User',
        email: participant?.email || '',
        latitude: ping.latitude,
        longitude: ping.longitude,
        accuracy: ping.accuracy,
        speed: ping.speed,
        updatedAt: ping.updatedAt,
      };
    });
  }
}

export default new CircleService();
