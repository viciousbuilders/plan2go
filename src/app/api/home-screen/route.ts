import { NextResponse } from "next/server";
import { z } from "zod";
import { homeScreenManifest } from "@/app/t/[slug]/home-screen-manifest";
import { consumeRateLimit } from "@/server/rate-limit/ip-rate-limit";
import type { RateLimitPolicy } from "@/server/rate-limit/window";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import large from "./home-screen-512.png";
import small from "./home-screen-192.png";
import maskable from "./home-screen-maskable.png";

/**
 * A browser asks once as a trip's page opens, and a family on one trip in
 * one home shares an address. Set well over a household's pages and well
 * under a script.
 */
const POLICY: RateLimitPolicy = { windowSeconds: 60, maxRequests: 60 };

const ROUTE = "home-screen";

const querySchema = z.object({
  slug: z.string().min(1).max(80),
  key: z.string().min(1).max(200).optional(),
});

/**
 * Never kept on the way: the trip's name can change, and the planner's
 * answer carries its key, which nothing of plan2go's keeps in the browser.
 */
const FRESH = { "Cache-Control": "no-store" } as const;

const NOT_HERE = "There is no trip at this link.";

/**
 * The web app manifest a trip's page points to, which a phone reads when the
 * page is put on its Home Screen: the trip's name, the pin, and the page to
 * open (see home-screen-manifest.ts).
 *
 * A read, so the key is never checked: the slug is all it takes to read the
 * trip, and the answer says less than the read only page does. A key given
 * is only written into the address the planner's icon opens, which is the
 * planner's own page, and that page checks it, as it checks every key; only
 * the planner's page points here with one, and only once its key has passed.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const limit = await consumeRateLimit(ROUTE, request.headers, POLICY);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many asks for this trip's app from this connection." },
      {
        status: 429,
        headers: { ...FRESH, "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: NOT_HERE }, { status: 400, headers: FRESH });
  }
  const { slug, key } = parsed.data;

  const trip = await prismaTripRepository.findBySlug(slug);
  if (trip === null) {
    return NextResponse.json({ error: NOT_HERE }, { status: 404, headers: FRESH });
  }

  return NextResponse.json(
    homeScreenManifest(trip, key ?? null, {
      small: small.src,
      large: large.src,
      maskable: maskable.src,
    }),
    { headers: { ...FRESH, "Content-Type": "application/manifest+json" } },
  );
}
