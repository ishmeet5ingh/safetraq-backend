import { Router } from 'express';
import authMiddleware from '../../middleware/auth.middleware';
import validate from '../../middleware/validate.middleware';
import circleController from './circle.controller';
import {
  circleIdParamsSchema,
  createCircleBodySchema,
  inviteIdParamsSchema,
  inviteMemberBodySchema,
} from './circle.validation';

const router = Router();

router.use(authMiddleware);

router.get('/', circleController.getCircles);
router.post('/', validate({ body: createCircleBodySchema }), circleController.createCircle);

router.get('/invites/pending', circleController.getPendingInvites);
router.patch(
  '/invites/:inviteId/accept',
  validate({ params: inviteIdParamsSchema }),
  circleController.acceptInvite,
);
router.patch(
  '/invites/:inviteId/decline',
  validate({ params: inviteIdParamsSchema }),
  circleController.declineInvite,
);

router.get('/:circleId', validate({ params: circleIdParamsSchema }), circleController.getCircleById);
router.post(
  '/:circleId/invite',
  validate({ params: circleIdParamsSchema, body: inviteMemberBodySchema }),
  circleController.inviteMember,
);

router.get(
  '/:circleId/active-sharers',
  validate({ params: circleIdParamsSchema }),
  circleController.getActiveSharers,
);

export default router;