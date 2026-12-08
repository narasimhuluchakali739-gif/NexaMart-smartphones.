#!/bin/sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo 'DATABASE_URL is required; set it to the PostgreSQL runtime connection string.' >&2
  exit 1
fi

# Preserve compatibility with existing Render services that only define DATABASE_URL.
# Providers with a separate direct migration URL can still set DIRECT_URL explicitly.
export DIRECT_URL="${DIRECT_URL:-$DATABASE_URL}"

if [ "${NODE_ENV:-}" = "production" ] && [ -z "${JWT_SECRET:-}" ]; then
  echo 'JWT_SECRET is required in production.' >&2
  exit 1
fi

if ! npx prisma migrate deploy; then
  echo 'Migration deploy failed; checking whether the existing schema exactly matches the app.' >&2
  if npx prisma migrate diff --from-url "$DIRECT_URL" --to-schema-datamodel prisma/schema.prisma --exit-code; then
    echo 'Existing schema exactly matches the app; recording migration history without changing application data.'
    for migration_dir in prisma/migrations/*; do
      [ -d "$migration_dir" ] || continue
      migration_name=${migration_dir##*/}
      npx prisma migrate resolve --applied "$migration_name"
    done
    npx prisma migrate deploy
  else
    echo 'Existing schema differs from the app or cannot be reached; startup stopped without changing application data.' >&2
    exit 1
  fi
fi

case "${SEED_ON_START:-if-empty}" in
  true) npm run seed ;;
  if-empty) npm run seed:if-empty ;;
esac

exec node dist/src/server.js
