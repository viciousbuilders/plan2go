import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeRateLimit } from "@/server/rate-limit/ip-rate-limit";
import type { RateLimitPolicy } from "@/server/rate-limit/window";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";

/**
 * A page left open asks every few seconds while somebody is looking at it, and
 * a family looking at one trip from one home shares an address. Set well over
 * a household's open pages and well under a script.
 */
const POLICY: RateLimitPolicy = { windowSeconds: 60, maxRequests: 120 };

const ROUTE = "trip-revision";

const querySchema = z.object({
  slug: z.string().min(1).max(80),
});

/** Asked afresh every time, by every page, so nothing on the way may keep an answer. */
const FRESH = { "Cache-Control": "no-store" } as const;

/**
 * How many times a trip has been changed (see Trip.revision), for a page left
 * open on it to learn that it is behind: changed by someone else holding the
 * link, in another window, or by an assistant. The page draws itself again
 * only when the count has moved, so the trip is read whole only then.
 *
 * A read, so no edit token is asked for: the slug is the whole of what lets
 * anyone see the trip, and a count says nothing the page does not.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const limit = await consumeRateLimit(ROUTE, request.headers, POLICY);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checks for changes from this connection." },
      {
        status: 429,
        headers: { ...FRESH, "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "That trip could not be read." },
      { status: 400, headers: FRESH },
    );
  }

  const revision = await prismaTripRepository.findRevision(parsed.data.slug);
  if (revision === null) {
    return NextResponse.json(
      { error: "There is no trip at this link." },
      { status: 404, headers: FRESH },
    );
  }
  return NextResponse.json({ revision }, { headers: FRESH });
}
