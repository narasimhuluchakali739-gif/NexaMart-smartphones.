import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { ApiError } from './errors';

type TokenPayload = { sub: string; email: string; role: Role };

export const issueToken = (payload: TokenPayload, remember = true) => jwt.sign(payload, env.JWT_SECRET, { expiresIn: remember ? '7d' : '12h' });

export const requireAuth: RequestHandler = (req, _res, next) => {
  try {
    const token = req.cookies?.nexa_session ?? req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
    const payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch (error) { next(error instanceof ApiError ? error : new ApiError(401, 'UNAUTHORIZED', 'Your session has expired. Please sign in again.')); }
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.'));
  if (req.user.role !== Role.ADMIN) return next(new ApiError(403, 'FORBIDDEN', 'Administrator access is required.'));
  next();
};

