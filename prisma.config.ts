import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

/**
 * What the Prisma CLI works from, now that the schema holds no addresses.
 *
 * Prisma no longer reads .env by itself, so this does, where there is one. A
 * variable already set, by Vercel or on the command line, is kept, which is
 * how one command is pointed at the live database.
 */
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // The direct connection, since Neon's pooled one cannot hold the lock a
    // migration takes. Empty where there is none, as in GitHub's checks:
    // generating the client needs no database, and the commands that do say so.
    url: process.env.DIRECT_URL ?? "",
  },
});
