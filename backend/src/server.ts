import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

// Vercel invokes the exported Express application as a serverless function.
// Keep the listener only for local and container-based deployments.
if (process.env.VERCEL !== '1') {
  const server = app.listen(env.PORT, () => console.log(`NexaMart API listening on port ${env.PORT}`));
  const shutdown = async () => {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

// With the backend project root set to `backend/`, Vercel can discover this
// Express entrypoint and route requests to it without starting a long-lived server.
export = app;

