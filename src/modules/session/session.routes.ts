import { Router } from 'express';
import authMiddleware from '../../middleware/auth.middleware';
import validate from '../../middleware/validate.middleware';
import sessionController from './session.controller';
import {
  sessionIdParamsSchema,
  startSessionBodySchema,
} from './session.validation';

const router = Router();

router.use(authMiddleware);

router.get('/active', sessionController.getActiveSession);
router.post('/', validate({ body: startSessionBodySchema }), sessionController.startSession);
router.get('/:sessionId', validate({ params: sessionIdParamsSchema }), sessionController.getSessionById);
router.patch('/:sessionId/pause', validate({ params: sessionIdParamsSchema }), sessionController.pauseSession);
router.patch('/:sessionId/resume', validate({ params: sessionIdParamsSchema }), sessionController.resumeSession);
router.patch('/:sessionId/stop', validate({ params: sessionIdParamsSchema }), sessionController.stopSession);

export default router;