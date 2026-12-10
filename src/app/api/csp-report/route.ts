import { reportFailure } from "@/app/report-failure";
import { consumeRateLimit } from "@/server/rate-limit/ip-rate-limit";
import type { RateLimitPolicy } from "@/server/rate-limit/window";
import { policyReport } from "@/server/security/policy-report";

/** A page that breaks the policy breaks it once for each thing it loads, and no more is learnt after a few. */
const POLICY: RateLimitPolicy = { windowSeconds: 60, maxRequests: 10 };

const ROUTE = "csp-report";

/** Longer than any browser's report, and short enough to read without a second thought. */
const LONGEST_REPORT = 16_384;

/**
 * Where browsers say what the security policy being tried out would have
 * blocked (see next.config.ts). Answered the same whatever is sent, since
 * nobody reads the answer.
 *
 * Everything here is reported under one name, so however many of these arrive,
 * and whoever makes them up, they are told once an hour like any one failure.
 */
export async function POST(request: Request): Promise<Response> {
  const limit = await consumeRateLimit(ROUTE, request.headers, POLICY);
  const text = limit.allowed ? await request.text() : "";
  if (text !== "" && text.length <= LONGEST_REPORT) {
    const line = policyReport(parsed(text));
    if (line !== null) {
      reportFailure("The security policy being tried out would have blocked something", line);
    }
  }
  return new Response(null, { status: 204 });
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
