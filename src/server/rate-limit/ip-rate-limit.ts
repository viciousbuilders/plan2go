import { db, deploymentSecret } from "../db";
import { clientAddress, countedAs } from "./client-address";
import { clientKeyFor } from "./client-key";
import type { RateLimitDecision, RateLimitPolicy } from "./window";
import { decide, windowStartFor } from "./window";

/**
 * Count this request against the caller's window and say whether it is allowed.
 * Every public route handler calls this before it does any work. The caller is
 * its address, or for IPv6 the /64 network the address is on.
 *
 * `uses` is how much of the window the request takes: one, but for a request
 * that stands for several things paid for one by one, as a file does for the
 * maps in it.
 */
export async function consumeRateLimit(
  route: string,
  headers: Headers,
  policy: RateLimitPolicy,
  uses = 1,
  now: Date = new Date(),
): Promise<RateLimitDecision> {
  return consumeLimitFor(countedAs(clientAddress(headers)), route, policy, uses, now);
}

/**
 * The same count for a caller named some other way than by its address, as
 * "trip <slug>" for what one trip may ask for whoever asks. The name is kept
 * hashed with the deployment's secret, as an address is, so what was counted
 * cannot be read back out of the table.
 */
export async function consumeLimitFor(
  caller: string,
  route: string,
  policy: RateLimitPolicy,
  uses = 1,
  now: Date = new Date(),
): Promise<RateLimitDecision> {
  const windowStart = windowStartFor(now, policy);
  const clientKey = clientKeyFor(caller, deploymentSecret());

  const counted = await db.rateLimit.upsert({
    where: { clientKey_route_windowStart: { clientKey, route, windowStart } },
    create: { clientKey, route, windowStart, count: uses },
    update: { count: { increment: uses } },
    select: { count: true },
  });

  return decide(counted.count, now, windowStart, policy);
}
