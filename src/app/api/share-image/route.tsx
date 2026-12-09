import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { z } from "zod";
import { SHARE_IMAGE_SIZE, sharePreview } from "@/app/t/[slug]/share-preview";
import { consumeRateLimit } from "@/server/rate-limit/ip-rate-limit";
import type { RateLimitPolicy } from "@/server/rate-limit/window";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { SHARE_CARD_FONTS, ShareCard } from "./share-card";

/**
 * The apps that unfold a link fetch the picture from their own few machines,
 * so one address asks on behalf of everyone pasting links in them. The limit
 * is set well above what that comes to and well below a script, and a
 * picture already drawn is answered by the edge without counting.
 */
const POLICY: RateLimitPolicy = { windowSeconds: 60, maxRequests: 120 };

const ROUTE = "share-image";

const querySchema = z.object({
  slug: z.string().min(1).max(80),
  v: z.string().max(40).optional(),
});

/**
 * Kept for a day by whoever asks, and by our own edge, when the version asked
 * for is the trip's own: a picture at that address only changes when the
 * drawing does. Any other version is drawn fresh and kept by nobody, since
 * its address names a picture the trip no longer has.
 */
const KEPT_FOR_A_DAY = "public, max-age=86400, s-maxage=86400";

/**
 * The picture a link to a trip unfolds into when it is pasted into a message:
 * the trip's name, where it goes and when, beside the mascot.
 *
 * A read, so no edit token is asked for: the slug is the whole of what lets
 * anyone see the trip, and the picture shows nothing its page does not.
 */
export async function GET(request: Request): Promise<Response> {
  const limit = await consumeRateLimit(ROUTE, request.headers, POLICY);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many pictures asked for from this connection.",
        action: `Wait ${String(limit.retryAfterSeconds)} seconds and paste the link again.`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "That picture could not be read.", action: "Paste the link to the trip again." },
      { status: 400 },
    );
  }

  const trip = await prismaTripRepository.findBySlug(parsed.data.slug);
  if (trip === null) {
    return NextResponse.json(
      { error: "There is no trip at this link.", action: "Ask whoever sent it for the link again." },
      { status: 404 },
    );
  }

  const preview = sharePreview(trip);
  return new ImageResponse(<ShareCard preview={preview} />, {
    ...SHARE_IMAGE_SIZE,
    fonts: SHARE_CARD_FONTS,
    headers: {
      "Cache-Control": parsed.data.v === preview.version ? KEPT_FOR_A_DAY : "no-store",
      // The trip's name and dates, kept out of a search engine's pictures as
      // its pages are kept out of its results (see trip-lookup.ts).
      "X-Robots-Tag": "noindex",
    },
  });
}
