import { db } from "../db";
import type { RateLimitPolicy } from "../rate-limit/window";
import { windowStartFor } from "../rate-limit/window";
import { alertText } from "./alert-text";

/** Told once an hour about any one thing, however often it fails. */
const ONCE_AN_HOUR: RateLimitPolicy = { windowSeconds: 3600, maxRequests: 1 };

/** What alerts are counted as in the table every other count is kept in. */
const COUNTED_AS = "alerts";

/** A chat app that has not answered by then is not waited on. */
const GIVE_UP_AFTER_MS = 5_000;

/**
 * What this process has said, and the hour it said it in. Asked before the
 * table, so a page with thirty legs that all fail asks it once, and all there
 * is to go on when the database is the thing that is failing.
 */
const said = new Map<string, number>();

/** Whether nobody, on any machine, has said this yet this hour. */
async function firstToSay(failing: string, windowStart: Date): Promise<boolean> {
  const key = { clientKey: COUNTED_AS, route: failing, windowStart };
  try {
    const { count } = await db.rateLimit.upsert({
      where: { clientKey_route_windowStart: key },
      create: key,
      update: { count: { increment: 1 } },
      select: { count: true },
    });
    return count <= ONCE_AN_HOUR.maxRequests;
  } catch {
    // The database not answering is worth saying more than anything else is.
    return true;
  }
}

/**
 * Tells whoever runs the site that something is failing, in the Discord
 * channel whose webhook ALERT_WEBHOOK_URL is. Without one nothing is sent, and
 * the function log is all there is, as before.
 *
 * Says whether it was sent. It never throws, since it is only ever called
 * about something that has already gone wrong.
 */
export async function sendAlert(
  failing: string,
  cause: unknown,
  now: Date = new Date(),
): Promise<boolean> {
  const webhook = process.env.ALERT_WEBHOOK_URL?.trim() ?? "";
  const windowStart = windowStartFor(now, ONCE_AN_HOUR);
  if (webhook === "" || said.get(failing) === windowStart.getTime()) {
    return false;
  }
  said.set(failing, windowStart.getTime());
  if (!(await firstToSay(failing, windowStart))) {
    return false;
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Nobody is pinged by whatever an error happens to say.
      body: JSON.stringify({
        content: alertText(failing, cause),
        allowed_mentions: { parse: [] },
      }),
      signal: AbortSignal.timeout(GIVE_UP_AFTER_MS),
    });
    if (!response.ok) {
      console.error(`The alert was turned away with ${String(response.status)}`);
    }
    return response.ok;
  } catch (unsent) {
    console.error("The alert could not be sent", unsent);
    return false;
  }
}
