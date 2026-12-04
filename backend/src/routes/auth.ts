import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';
import { issueToken, requireAuth } from '../middleware/auth';
import { loginSchema, registerSchema } from '../validators';

export const authRouter = Router();
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' };

authRouter.post('/register', async (req, res) => {
  const input = registerSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (existing) throw new ApiError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
  const { password, ...profile } = input;
  const user = await prisma.user.create({ data: { ...profile, email: profile.email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), cart: { create: {} } }, select: { id: true, email: true, name: true, phone: true, role: true } });
  res.cookie('nexa_session', issueToken({ sub: user.id, email: user.email, role: user.role }), cookieOptions).status(201).json({ user });
});

authRouter.post('/login', async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  await prisma.cart.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
  res.cookie('nexa_session', issueToken({ sub: user.id, email: user.email, role: user.role }), cookieOptions).json({ user: { id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role } });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, email: true, name: true, phone: true, role: true } });
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Your account is unavailable.');
  res.json({ user });
});

authRouter.post('/logout', (_req, res) => res.clearCookie('nexa_session', { httpOnly: true, sameSite: 'lax', path: '/' }).json({ ok: true }));

