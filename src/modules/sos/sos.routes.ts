import { Router } from 'express';
import authMiddleware from '../../middleware/auth.middleware';
import validate from '../../middleware/validate.middleware';
import sosController from './sos.controller';
import { createSOSSchema } from './sos.validation';

const router = Router();

router.use(authMiddleware);

router.post('/', validate({ body: createSOSSchema }), sosController.createSOS);

export default router;