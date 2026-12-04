import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details: unknown = null) { super(message); }
}

export const notFound = (_req: any, _res: any, next: any) => next(new ApiError(404, 'NOT_FOUND', 'The requested resource was not found.'));

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted information.', details: err.flatten() } });
    return;
  }
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }
  const prismaCode = (err as any)?.code;
  const status = Number((err as any)?.status) || (prismaCode === 'P2002' ? 409 : prismaCode === 'P2025' ? 404 : 500);
  const code = prismaCode === 'P2002' ? 'CONFLICT' : prismaCode === 'P2025' ? 'NOT_FOUND' : 'INTERNAL_ERROR';
  if (process.env.NODE_ENV !== 'test') {
    console.error('Request failed:', {
      type: err instanceof Error ? err.name : 'UnknownError',
      code: typeof prismaCode === 'string' ? prismaCode : 'UNEXPECTED_ERROR',
    });
  }
  res.status(status).json({ error: { code, message: status >= 500 ? 'Something went wrong. Please try again.' : ((err as Error).message || 'The request could not be completed.'), details: null } });
};

