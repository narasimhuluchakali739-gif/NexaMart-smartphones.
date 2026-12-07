#!/bin/sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo 'DATABASE_URL is required; set it to the Render PostgreSQL connection string.' >&2
  exit 1
fi

if [ "${NODE_ENV:-}" = "production" ] && [ -z "${JWT_SECRET:-}" ]; then
  echo 'JWT_SECRET is required in production.' >&2
  exit 1
fi

if ! npx prisma migrate deploy; then
  echo 'Migration deploy failed; checking whether the existing schema already matches this app.' >&2
  if npx prisma migrate diff \
    --from-url "$DATABASE_URL" \
    --to-schema-datamodel prisma/schema.prisma \
    --exit-code; then
    echo 'Existing schema matches the current Prisma schema; recording the checked-in migrations as applied.'
    for migration_dir in prisma/migrations/*; do
      [ -d "$migration_dir" ] || continue
      migration_name=${migration_dir##*/}
      npx prisma migrate resolve --applied "$migration_name"
    done
    npx prisma migrate deploy
  else
    echo 'Existing schema differs from the app; no baseline was recorded. Review the schema diff before changing migration history.' >&2
    exit 1
  fi
fi

case "${SEED_ON_START:-false}" in
  true) npm run seed ;;
  if-empty) npm run seed:if-empty ;;
esac

exec node dist/src/server.js
