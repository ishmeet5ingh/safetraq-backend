import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import circleService from './circle.service';

const getSingleParam = (value: string | string[] | undefined): string => {
  if (Array.isArray(value)) {
    return value[0] || '';
  }
  return value || '';
};

class CircleController {
  createCircle = asyncHandler(async (req: Request, res: Response) => {
    const { name, type, description } = req.body as {
      name: string;
      type?: 'family' | 'partner' | 'friends' | 'team';
      description?: string;
    };

    const circle = await circleService.createCircle({
      userId: req.userId as string,
      name,
      type,
      description,
    });

    res.status(201).json({
      success: true,
      message: 'Circle created successfully',
      data: circle,
    });
  });

  getCircles = asyncHandler(async (req: Request, res: Response) => {
    const circles = await circleService.getCirclesForUser(req.userId as string);

    res.status(200).json({
      success: true,
      message: 'Circles fetched successfully',
      data: circles,
    });
  });

  getCircleById = asyncHandler(async (req: Request, res: Response) => {
    const circleId = getSingleParam(req.params.circleId);
    const circle = await circleService.getCircleById(circleId, req.userId as string);

    res.status(200).json({
      success: true,
      message: 'Circle fetched successfully',
      data: circle,
    });
  });

  inviteMember = asyncHandler(async (req: Request, res: Response) => {
    const circleId = getSingleParam(req.params.circleId);

    const { email, role } = req.body as {
      email: string;
      role?: 'admin' | 'member';
    };

    const circle = await circleService.inviteMember({
      circleId,
      actorUserId: req.userId as string,
      email,
      role,
    });

    res.status(200).json({
      success: true,
      message: 'Invite sent successfully',
      data: circle,
    });
  });

  getPendingInvites = asyncHandler(async (req: Request, res: Response) => {
    const invites = await circleService.getPendingInvites(req.userId as string);

    res.status(200).json({
      success: true,
      message: 'Pending invites fetched successfully',
      data: invites,
    });
  });

  acceptInvite = asyncHandler(async (req: Request, res: Response) => {
    const inviteId = getSingleParam(req.params.inviteId);
    const circle = await circleService.acceptInvite(inviteId, req.userId as string);

    res.status(200).json({
      success: true,
      message: 'Invite accepted successfully',
      data: circle,
    });
  });

  declineInvite = asyncHandler(async (req: Request, res: Response) => {
    const inviteId = getSingleParam(req.params.inviteId);
    const result = await circleService.declineInvite(inviteId, req.userId as string);

    res.status(200).json({
      success: true,
      message: 'Invite declined successfully',
      data: result,
    });
  });

  getActiveSharers = asyncHandler(async (req: Request, res: Response) => {
  const circleId = getSingleParam(req.params.circleId);
  const data = await circleService.getActiveSharers(circleId, req.userId as string);

  res.status(200).json({
    success: true,
    message: 'Active sharers fetched successfully',
    data,
  });
});
}

export default new CircleController();