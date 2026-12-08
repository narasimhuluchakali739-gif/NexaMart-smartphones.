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
  const databaseUnavailable = err instanceof Error && err.name === 'PrismaClientInitializationError'
    || ['P1000', 'P1001', 'P1002', 'P1017', 'P2024'].includes(prismaCode);
  const status = databaseUnavailable ? 503 : Number((err as any)?.status) || (prismaCode === 'P2002' ? 409 : prismaCode === 'P2025' ? 404 : 500);
  const code = databaseUnavailable ? 'DATABASE_UNAVAILABLE' : prismaCode === 'P2002' ? 'CONFLICT' : prismaCode === 'P2025' ? 'NOT_FOUND' : 'INTERNAL_ERROR';
  if (process.env.NODE_ENV !== 'test') {
    console.error('Request failed:', {
      type: err instanceof Error ? err.name : 'UnknownError',
      code: typeof prismaCode === 'string' ? prismaCode : 'UNEXPECTED_ERROR',
    });
  }
  const message = databaseUnavailable
    ? 'The catalog database is unavailable. Please try again shortly.'
    : status >= 500 ? 'Something went wrong. Please try again.' : ((err as Error).message || 'The request could not be completed.');
  res.status(status).json({ error: { code, message, details: null } });
};

