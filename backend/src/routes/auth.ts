import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { ApiError } from '../middleware/errors';
import { issueToken, requireAuth } from '../middleware/auth';
import { changePasswordSchema, forgotPasswordSchema, loginSchema, profilePatchSchema, registerSchema, resetPasswordSchema } from '../validators';

export const authRouter = Router();
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' };
const publicUser = { id: true, email: true, name: true, phone: true, role: true } as const;
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

authRouter.post('/register', async (req, res) => {
  const input = registerSchema.parse(req.body);
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ApiError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
  const { password, ...profile } = input;
  const user = await prisma.user.create({
    data: { ...profile, email, phone: profile.phone || null, passwordHash: await bcrypt.hash(password, 12), cart: { create: {} } },
    select: publicUser,
  });
  res.cookie('nexa_session', issueToken({ sub: user.id, email: user.email, role: user.role }), cookieOptions).status(201).json({ user });
});

authRouter.post('/login', async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  await prisma.cart.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
  const remembered = input.remember;
  const sessionCookie = remembered ? cookieOptions : { ...cookieOptions, maxAge: undefined };
  res.cookie('nexa_session', issueToken({ sub: user.id, email: user.email, role: user.role }, remembered), sessionCookie).json({ user: { id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role } });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: publicUser });
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Your account is unavailable.');
  res.json({ user });
});

authRouter.patch('/me', requireAuth, async (req, res) => {
  const profile = profilePatchSchema.parse(req.body);
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: profile, select: publicUser });
  res.json({ user });
});

authRouter.post('/change-password', requireAuth, async (req, res) => {
  const input = changePasswordSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) throw new ApiError(400, 'CURRENT_PASSWORD_INVALID', 'Your current password is incorrect.');
  if (await bcrypt.compare(input.newPassword, user.passwordHash)) throw new ApiError(400, 'PASSWORD_UNCHANGED', 'Choose a new password you have not used before.');
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(input.newPassword, 12) } });
  res.clearCookie('nexa_session', { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' }).json({ ok: true, message: 'Password updated. Sign in again to continue.' });
});

authRouter.post('/forgot-password', async (req, res) => {
  const { email: rawEmail } = forgotPasswordSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: rawEmail.toLowerCase() }, select: { id: true } });
  const response: { message: string; resetUrl?: string } = {
    message: 'If an account exists for that address, reset instructions will be available once email delivery is configured.',
  };

  if (user) {
    const token = randomBytes(32).toString('hex');
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: digest(token), expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
    if (env.NODE_ENV !== 'production') {
      const resetUrl = new URL('/reset-password', env.FRONTEND_URL);
      resetUrl.searchParams.set('token', token);
      response.resetUrl = resetUrl.toString();
      response.message = 'Email delivery is not configured. Use this development-only reset link within 30 minutes.';
    }
  }
  res.json(response);
});

authRouter.post('/reset-password', async (req, res) => {
  const input = resetPasswordSchema.parse(req.body);
  const token = await prisma.passwordResetToken.findUnique({ where: { tokenHash: digest(input.token) } });
  if (!token || token.expiresAt <= new Date()) {
    if (token) await prisma.passwordResetToken.delete({ where: { id: token.id } });
    throw new ApiError(400, 'RESET_LINK_INVALID', 'This reset link is invalid or has expired. Request a new one.');
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: token.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: token.userId } }),
  ]);
  res.json({ ok: true, message: 'Your password has been reset. Sign in with your new password.' });
});

authRouter.post('/logout', (_req, res) => res.clearCookie('nexa_session', { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' }).json({ ok: true }));
