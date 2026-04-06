import cors from 'cors';
import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import errorMiddleware from './middleware/error.middleware';
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/user/user.routes';
import circleRoutes from './modules/circle/circle.routes';
import sessionRoutes from './modules/session/session.routes';
import sosRoutes from './modules/sos/sos.routes';

const app: Application = express();

app.use(
  cors({
    origin: env.CLIENT_URL ? [env.CLIENT_URL] : true,
    credentials: true,
  }),
);

app.use(helmet());
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/circles', circleRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/sos', sosRoutes);

app.use(errorMiddleware);

export default app;