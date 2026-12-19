import { NextResponse } from "next/server";
import { z } from "zod";
import { createGooglePlacesProvider } from "@/adapters/places/google-places";
import { reportFailure } from "@/app/report-failure";
import { checkEditAccess } from "@/server/ownership/edit-access";
import { googleMapsApiKey } from "@/server/places/google-key";
import { placePhotoFor } from "@/server/places/place-photo";
import { consumeRateLimit } from "@/server/rate-limit/ip-rate-limit";
import type { RateLimitPolicy } from "@/server/rate-limit/window";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";

/**
 * Each picture is paid for and none is kept, so this is the most one connection
 * can spend on them in a day. Over the day, since what is allowed every minute
 * adds up all day long. The sheet asks for the pictures in sight, four or so of
 * a place's ten, and the reader's own browser holds them for the day, so this is
 * some twenty five places opened by everybody at one address. Past it a sheet
 * opens without its photos, and says where else to see them.
 *
 * Google holds the whole site to a quota for the day as well, and this is half
 * of the one the README says to set, so that no one visitor can use up
 * everybody's.
 */
const POLICY: RateLimitPolicy = { windowSeconds: 86_400, maxRequests: 100 };

const ROUTE = "places-photo";

/**
 * The widths the sheet draws: the picture across the top, the strip under
 * it, and one opened to fill the window, which is asked for only when it is
 * and at whichever of two densities the screen looking at it has.
 */
const WIDTHS = [4800, 3200, 1600, 800, 320] as const;

/** As many as a card holds. */
const MOST_PHOTOS = 10;

const querySchema = z.object({
  slug: z.string().min(1).max(80),
  id: z.string().min(1).max(300),
  at: z.coerce.number().int().min(0).max(MOST_PHOTOS - 1),
  width: z.coerce.number().int().refine((value) => WIDTHS.some((width) => width === value)),
  /** The edit key, from whoever is looking at a place before putting it on the day. */
  key: z.string().min(1).max(200).optional(),
});

/**
 * One picture of a place, served from here so the provider's key never
 * reaches the browser. Passed on and not kept: the reader's own browser may
 * hold it for the day, so a place closed and opened again is not paid for
 * twice, and nobody else does. A place not on the trip is shown to whoever
 * holds the edit key, as its card is.
 *
 * The bytes go out as they come in. A picture at the viewer's size is over a
 * megabyte and the provider hands it over slowly, and the person waiting is
 * looking at a soft copy until the last of it lands, so nothing here holds
 * the stream.
 */
export async function GET(request: Request): Promise<Response> {
  // Counted before anything else is read, so a connection over its limit is
  // turned away without costing the database anything more than the count.
  const limit = await consumeRateLimit(ROUTE, request.headers, POLICY);
  if (!limit.allowed) {
    return new Response(null, {
      status: 429,
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  const apiKey = googleMapsApiKey();
  if (apiKey === null) {
    return new Response(null, { status: 503 });
  }

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return new Response(null, { status: 400 });
  }

  const { slug, id, at, width, key } = parsed.data;
  const onTrip = await prismaTripRepository.findPlaceByProviderId(slug, id);
  if (onTrip === null) {
    const access =
      key === undefined
        ? null
        : await checkEditAccess({ slug, presentedKey: key, repository: prismaTripRepository });
    if (access?.status !== "granted") {
      return new Response(null, { status: 404 });
    }
  }

  try {
    const image = await placePhotoFor(id, at, width, createGooglePlacesProvider({ apiKey }));
    if (image === null) {
      return new Response(null, { status: 404 });
    }
    const headers = new Headers({
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=86400",
    });
    if (image.byteLength !== null) {
      // So the browser knows how far along a picture it is drawing softly is.
      headers.set("Content-Length", String(image.byteLength));
    }
    return new Response(image.body, { headers });
  } catch (cause) {
    reportFailure("Place photo failed", cause);
    return NextResponse.json({ error: "Could not reach the place service." }, { status: 502 });
  }
}
