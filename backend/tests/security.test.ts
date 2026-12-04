import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { issueToken, requireAdmin, requireAuth } from '../src/middleware/auth';
import { errorHandler } from '../src/middleware/errors';

function protectedApp() {
  const app = express();
  app.get('/admin', requireAuth, requireAdmin, (_req,res)=>res.json({ allowed: true }));
  app.use(errorHandler);
  return app;
}

describe('admin role checks', () => {
  it('returns 401 when a guest requests an admin route', async () => {
    const response = await request(protectedApp()).get('/admin');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
  it('returns 403 for an authenticated customer', async () => {
    const token = issueToken({ sub: 'customer-test', email: 'customer@example.test', role: Role.CUSTOMER });
    const response = await request(protectedApp()).get('/admin').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });
  it('allows an authenticated administrator', async () => {
    const token = issueToken({ sub: 'admin-test', email: 'admin@example.test', role: Role.ADMIN });
    const response = await request(protectedApp()).get('/admin').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.allowed).toBe(true);
  });
});

