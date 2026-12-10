import { createHash, timingSafeEqual } from "node:crypto";

/** Compared as hashes, which are the same length whatever was sent. */
function digest(text: string): Buffer {
  return createHash("sha256").update(text, "utf8").digest();
}

/**
 * Whether a request is the scheduler's: it carries the secret that Vercel
 * sends with every run it starts, as `Authorization: Bearer <CRON_SECRET>`.
 * With no secret set there is no telling, so nobody is the scheduler.
 */
export function isScheduler(authorization: string | null, secret: string | undefined): boolean {
  if (authorization === null || secret === undefined || secret.trim() === "") {
    return false;
  }
  return timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`));
}
