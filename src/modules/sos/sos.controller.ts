import { Request, Response } from 'express';
import AuditLog from '../../models/AuditLog';
import CircleMember from '../../models/CircleMember';
import SOSAlert from '../../models/SOSAlert';
import { getIo } from '../../sockets/socket';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import sessionService from '../session/session.service';

class SOSController {
  createSOS = asyncHandler(async (req: Request, res: Response) => {
    const { sessionId, message, latitude, longitude } = req.body as {
      sessionId?: string;
      message?: string;
      latitude?: number;
      longitude?: number;
    };

    let broadcastUserIds: string[] = [];

    if (sessionId) {
      const session = await sessionService.ensureSessionAccess(sessionId, req.userId as string);

      if (String(session.ownerUserId) !== req.userId) {
        throw ApiError.forbidden('Only the session owner can trigger SOS for that session');
      }

      if (session.circleId) {
        const members = await CircleMember.find({
          circleId: session.circleId,
          status: 'active',
        }).lean();

        broadcastUserIds = members
          .map((item) => item.userId)
          .filter(Boolean)
          .map((id) => String(id))
          .filter((id) => id !== req.userId);
      }
    }

    const alert = await SOSAlert.create({
      userId: req.userId,
      sessionId,
      message,
      latitude,
      longitude,
      status: 'active',
      triggeredAt: new Date(),
    });

    await AuditLog.create({
      actorUserId: req.userId,
      subjectUserId: req.userId,
      action: 'sos_triggered',
      entityType: 'SOSAlert',
      entityId: String(alert._id),
      metadata: {
        sessionId,
      },
      createdAt: new Date(),
    });

    const io = getIo();

    broadcastUserIds.forEach((userId) => {
      io.to(`user:${userId}`).emit('sos:received', {
        alertId: String(alert._id),
        sessionId,
        message: message || 'Emergency alert received',
      });
    });

    res.status(201).json({
      success: true,
      message: 'SOS sent successfully',
      data: alert,
    });
  });
}

export default new SOSController();