import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

type AppError = Error & {
  statusCode?: number;
};

const errorMiddleware = (
  error: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal server error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(env.NODE_ENV !== 'production' && {
      stack: error.stack,
    }),
  });
};

export default errorMiddleware;