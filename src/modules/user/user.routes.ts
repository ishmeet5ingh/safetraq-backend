import { Router } from 'express';
import authMiddleware from '../../middleware/auth.middleware';
import validate from '../../middleware/validate.middleware';
import userController from './user.controller';
import {
  getLiveUsersQuerySchema,
  updateLocationBodySchema,
} from './user.validation';

const router = Router();

router.use(authMiddleware);

router.get('/profile', userController.getProfile);
router.put('/location', validate({ body: updateLocationBodySchema }), userController.updateCurrentLocation);
router.get('/live', validate({ query: getLiveUsersQuerySchema }), userController.getLiveUsers);

export default router;