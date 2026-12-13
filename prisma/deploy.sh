#!/bin/sh
# pnpm db:deploy: brings the database DIRECT_URL names up to the migrations in
# prisma/migrations, then checks that it matches prisma/schema.prisma exactly.
#
# Every production build runs it once the app has built (package.json's
# vercel-build), so a schema change reaches the live database only with a
# deployment that built, and a minute before that deployment takes over. If
# anything here fails, so does the deployment, and the one before keeps running.
set -eu

prisma() {
  pnpm exec prisma "$@"
}

matches_schema() {
  prisma migrate diff \
    --from-schema-datasource prisma/schema.prisma \
    --to-schema-datamodel prisma/schema.prisma \
    --exit-code
}

if applied=$(prisma migrate deploy 2>&1); then
  printf '%s\n' "$applied"
else
  printf '%s\n' "$applied"
  case $applied in
    # A database set up with db push, before there were migrations, has every
    # table and no record of any migration, and migrate deploy refuses it.
    *P3005*) ;;
    *) exit 1 ;;
  esac
  # If it already matches the schema, it already holds everything the
  # migrations make, and recording them as applied is all taking it over needs.
  if ! matches_schema; then
    echo "This database was set up without migrations and differs from prisma/schema.prisma as listed above, so it was left as it is. Bring it in line the old way, with prisma db push against it once, then deploy again." >&2
    exit 1
  fi
  for migration in prisma/migrations/*/; do
    prisma migrate resolve --applied "$(basename "$migration")"
  done
fi

# A schema change committed without its migration applies nothing above, and
# leaves the database short of what the new code reads.
if ! matches_schema; then
  echo "The database does not match prisma/schema.prisma, as listed above. If the schema changed, make its migration with pnpm db:migrate --name what-changed and commit it." >&2
  exit 1
fi
