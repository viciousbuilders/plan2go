import { MILLIS_PER_DAY } from "@/core/time/minutes";
import { db } from "../db";

/**
 * How long a count of somebody's requests is kept. The longest window any
 * limit has is an hour, so a day old it decides nothing, and all it still says
 * is that a connection was here.
 */
const COUNTS_KEPT_FOR = MILLIS_PER_DAY;

/** How many rows went, by what they were. */
export interface Deleted {
  readonly travelTimes: number;
  readonly searches: number;
  readonly places: number;
  readonly placeCards: number;
  readonly photos: number;
  readonly maps: number;
  readonly requestCounts: number;
}

/**
 * Deletes everything kept only for a while whose while is over: every answer
 * of the providers' past the time it was given, and every request count past
 * use. And every picture, whatever time it was given. Photos and drawn maps
 * were kept for a month until December 2026 and are not kept at all now, so
 * any still here is left over from then.
 *
 * Nothing on the site reads a row past its time, so nothing there changes. What
 * changes is that an answer said to be kept for a day or a month is, and that
 * the database does not fill up with pictures nobody will be shown again. A
 * trip is never touched: it is kept until whoever holds its editing link
 * deletes it.
 */
export async function deleteExpired(now: Date): Promise<Deleted> {
  const over = { where: { expiresAt: { lte: now } } };
  const [travelTimes, searches, places, placeCards, photos, maps, requestCounts] =
    await Promise.all([
      db.legCache.deleteMany(over),
      db.placeSearchCache.deleteMany(over),
      db.placeDetailsCache.deleteMany(over),
      db.placeCardCache.deleteMany(over),
      db.placePhotoCache.deleteMany(),
      db.staticMapCache.deleteMany(),
      db.rateLimit.deleteMany({
        where: { windowStart: { lt: new Date(now.getTime() - COUNTS_KEPT_FOR) } },
      }),
    ]);
  return {
    travelTimes: travelTimes.count,
    searches: searches.count,
    places: places.count,
    placeCards: placeCards.count,
    photos: photos.count,
    maps: maps.count,
    requestCounts: requestCounts.count,
  };
}
