FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm install --no-audit --no-fund
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./
COPY src ./src
COPY prisma/seed.ts ./prisma/seed.ts
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=base --chown=app:app /app/node_modules ./node_modules
COPY --from=base --chown=app:app /app/dist ./dist
COPY --from=base --chown=app:app /app/prisma ./prisma
COPY --from=base --chown=app:app /app/package.json ./package.json
COPY --from=base --chown=app:app /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=base --chown=app:app /app/node_modules/@prisma ./node_modules/@prisma
USER app
EXPOSE 4000
CMD ["sh", "-c", "if [ -z \"${DATABASE_URL:-}\" ]; then echo 'DATABASE_URL is required; set it to the Render PostgreSQL internal connection string.' >&2; exit 1; fi; if [ \"${NODE_ENV:-}\" = \"production\" ] && [ -z \"${JWT_SECRET:-}\" ]; then echo 'JWT_SECRET is required in production.' >&2; exit 1; fi; npx prisma migrate deploy && if [ \"${SEED_ON_START:-false}\" = \"true\" ]; then npm run seed; elif [ \"${SEED_ON_START:-false}\" = \"if-empty\" ]; then npm run seed:if-empty; fi && node dist/src/server.js"]

