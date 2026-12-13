#!/bin/sh
# pnpm db:migrate --name what-changed: makes a change to prisma/schema.prisma
# into a migration in prisma/migrations, applies it to the database DIRECT_URL
# names, then generates the client again, which Prisma no longer does by itself.
set -eu

pnpm exec prisma migrate dev "$@"
pnpm exec prisma generate
