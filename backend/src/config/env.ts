import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url().default('postgresql://nexamart:nexamart_dev@localhost:5432/nexamart?schema=public'),
  JWT_SECRET: z.string().min(32).default('local-development-secret-change-this-before-deploy'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
});

export const env = schema.parse(process.env);
if (env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set in production.');
}

