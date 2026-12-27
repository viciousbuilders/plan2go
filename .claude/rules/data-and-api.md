---
description: Rules for persistence, route handlers, and the Prisma schema.
paths:
  - "src/server/**"
  - "src/app/api/**"
  - "prisma/**"
---

# Data and API

Keys are server side. No API key, secret, or upstream URL is exposed through a
`NEXT_PUBLIC_` variable or shipped to the browser, but for the map's own browser key,
which CLAUDE.md explains.

The cache is our own table, keyed by exactly the inputs that determine the answer and
nothing else. A cache keyed by something the caller can vary freely is not a cache.

Rate limit every public route handler by IP, from the first commit rather than before
launch.

Zod at every boundary: request bodies, query parameters, upstream responses, and
anything read from a cookie. Types are inferred from the schema with `z.infer`. Never
hand write an interface that runs alongside a schema, because the two drift.

Mutations require a valid edit token. Reads never do. A read path that checks the token
has broken sharing.

No raw SQL. No `$queryRaw`, no `$executeRaw`. If Prisma cannot express it, that is a
schema conversation, not an escape hatch.

Repositories return core model types. Prisma types stop at the repository boundary and
never travel upwards.

Schema changes are migrations, in `prisma/migrations`. `pnpm db:migrate --name
what-changed` writes one from `prisma/schema.prisma` and applies it to the database
`.env` names. Always pass a name, since without one it waits at a prompt, and commit
the migration with the code that needs it. A production build applies what the live
database lacks once the app has built, through `prisma/deploy.sh`, and fails, leaving
the deployment before running, if the database then differs from the schema. That
deployment keeps serving the changed database for a minute, so a change follows the
README's "Changing the schema": a new required field has a default, a removal is
`@ignore` first and deleted a deployment later, and a rename is `@map`.
