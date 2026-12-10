import { db, deploymentSecret } from "../db";
import { clientAddress, countedAs } from "./client-address";
import { clientKeyFor } from "./client-key";
import type { RateLimitDecision, RateLimitPolicy } from "./window";
import { decide, windowStartFor } from "./window";

/**
 * Count this request against the caller's window and say whether it is allowed.
 * Every public route handler calls this before it does any work. The caller is
 * its address, or for IPv6 the /64 network the address is on.
 */
export async function consumeRateLimit(
  route: string,
  headers: Headers,
  policy: RateLimitPolicy,
  now: Date = new Date(),
): Promise<RateLimitDecision> {
  const windowStart = windowStartFor(now, policy);
  const clientKey = clientKeyFor(countedAs(clientAddress(headers)), deploymentSecret());

  const counted = await db.rateLimit.upsert({
    where: { clientKey_route_windowStart: { clientKey, route, windowStart } },
    create: { clientKey, route, windowStart },
    update: { count: { increment: 1 } },
    select: { count: true },
  });

  return decide(counted.count, now, windowStart, policy);
}
