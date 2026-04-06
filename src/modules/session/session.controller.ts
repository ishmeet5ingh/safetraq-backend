import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import sessionService from './session.service';
import { getIo } from '../../sockets/socket';

const getSingleParam = (value: string | string[] | undefined): string => {
  if (Array.isArray(value)) {
    return value[0] || '';
  }
  return value || '';
};

class SessionController {
  startSession = asyncHandler(async (req: Request, res: Response) => {
    const { title, circleId, durationMinutes } = req.body as {
      title: string;
      circleId?: string;
      durationMinutes?: number;
    };

    const session = await sessionService.startSession({
      userId: req.userId as string,
      title,
      circleId,
      durationMinutes,
    });

    const io = getIo();

    io.to(`session:${session._id}`).emit('session:updated', {
      sessionId: session._id,
      status: session.status,
      circleId: session.circle?._id,
    });

    if (session.circle?._id) {
      io.emit('circle:active-sharers:changed', {
        circleId: session.circle._id,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Session started successfully',
      data: session,
    });
  });

  getActiveSession = asyncHandler(async (req: Request, res: Response) => {
    const session = await sessionService.getActiveSessionForUser(req.userId as string);

    res.status(200).json({
      success: true,
      message: 'Active session fetched successfully',
      data: session,
    });
  });

  getSessionById = asyncHandler(async (req: Request, res: Response) => {
    const sessionId = getSingleParam(req.params.sessionId);
    const session = await sessionService.getSessionById(sessionId, req.userId as string);

    res.status(200).json({
      success: true,
      message: 'Session fetched successfully',
      data: session,
    });
  });

  pauseSession = asyncHandler(async (req: Request, res: Response) => {
    const sessionId = getSingleParam(req.params.sessionId);

    const session = await sessionService.updateSessionStatus(
      sessionId,
      req.userId as string,
      'paused',
    );

    const io = getIo();

    io.to(`session:${sessionId}`).emit('session:updated', {
      sessionId,
      status: 'paused',
      circleId: session.circle?._id,
    });

    if (session.circle?._id) {
      io.emit('circle:active-sharers:changed', {
        circleId: session.circle._id,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Session paused successfully',
      data: session,
    });
  });

  resumeSession = asyncHandler(async (req: Request, res: Response) => {
    const sessionId = getSingleParam(req.params.sessionId);

    const session = await sessionService.updateSessionStatus(
      sessionId,
      req.userId as string,
      'active',
    );

    const io = getIo();

    io.to(`session:${sessionId}`).emit('session:updated', {
      sessionId,
      status: 'active',
      circleId: session.circle?._id,
    });

    if (session.circle?._id) {
      io.emit('circle:active-sharers:changed', {
        circleId: session.circle._id,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Session resumed successfully',
      data: session,
    });
  });

  stopSession = asyncHandler(async (req: Request, res: Response) => {
    const sessionId = getSingleParam(req.params.sessionId);

    const session = await sessionService.updateSessionStatus(
      sessionId,
      req.userId as string,
      'ended',
    );

    const io = getIo();

    io.to(`session:${sessionId}`).emit('session:updated', {
      sessionId,
      status: 'ended',
      circleId: session.circle?._id,
    });

    if (session.circle?._id) {
      io.emit('circle:active-sharers:changed', {
        circleId: session.circle._id,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Session stopped successfully',
      data: session,
    });
  });
}

export default new SessionController();