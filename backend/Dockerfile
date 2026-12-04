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
CMD ["sh", "-c", "npx prisma migrate deploy && if [ \"${SEED_ON_START:-false}\" = \"true\" ]; then npm run seed; fi && node dist/src/server.js"]

