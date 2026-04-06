import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';

type ValidationSchema = {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
};

const validate =
  (schema: ValidationSchema) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (schema.body) {
      const bodyResult = schema.body.safeParse(req.body);

      if (!bodyResult.success) {
        res.status(400).json({
          success: false,
          message: 'Body validation failed',
          errors: bodyResult.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }

      req.body = bodyResult.data as Request['body'];
    }

    if (schema.query) {
      const queryResult = schema.query.safeParse(req.query);

      if (!queryResult.success) {
        res.status(400).json({
          success: false,
          message: 'Query validation failed',
          errors: queryResult.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }

      req.query = queryResult.data as Request['query'];
    }

    if (schema.params) {
      const paramsResult = schema.params.safeParse(req.params);

      if (!paramsResult.success) {
        res.status(400).json({
          success: false,
          message: 'Params validation failed',
          errors: paramsResult.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }

      req.params = paramsResult.data as Request['params'];
    }

    next();
  };

export default validate;