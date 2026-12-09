import { headers } from "next/headers";
import { consumeRateLimit } from "@/server/rate-limit/ip-rate-limit";
import { SAVE_POLICY, SAVE_ROUTE } from "@/server/trips/save-budget";

/**
 * A change counted against the connection's budget for changes, before
 * anything about it is read, as every public route is counted. Null when the
 * change may go ahead, and otherwise the sentence the planner shows in its
 * place, which says how long to wait.
 */
export async function saveRefusal(): Promise<string | null> {
  const limit = await consumeRateLimit(SAVE_ROUTE, await headers(), SAVE_POLICY);
  if (limit.allowed) {
    return null;
  }
  return `Too many changes from this connection. Wait ${String(limit.retryAfterSeconds)} seconds and try it again.`;
}
