import { MILLIS_PER_DAY } from "@/core/time/minutes";
import { db } from "../db";

/**
 * How long a count of somebody's requests is kept. The longest window any
 * limit has is a day, so once it is a day old it decides nothing, and all it
 * still says is that a connection was here. No limit may be given a longer one
 * without this being made longer, and the privacy page with it.
 */
const COUNTS_KEPT_FOR = MILLIS_PER_DAY;

/** How many rows went, by what they were. */
export interface Deleted {
  readonly travelTimes: number;
  readonly searches: number;
  readonly places: number;
  readonly placeCards: number;
  readonly requestCounts: number;
}

/**
 * Deletes everything kept only for a while whose while is over: every answer
 * of the providers' past the time it was given, and every request count past
 * use. Pictures are not among them, since none is ever kept.
 *
 * Nothing on the site reads a row past its time, so nothing there changes. What
 * changes is that an answer said to be kept for a day or a month is. A trip is
 * never touched: it is kept until whoever holds its editing link deletes it.
 */
export async function deleteExpired(now: Date): Promise<Deleted> {
  const over = { where: { expiresAt: { lte: now } } };
  const [travelTimes, searches, places, placeCards, requestCounts] = await Promise.all([
    db.legCache.deleteMany(over),
    db.placeSearchCache.deleteMany(over),
    db.placeDetailsCache.deleteMany(over),
    db.placeCardCache.deleteMany(over),
    db.rateLimit.deleteMany({
      where: { windowStart: { lt: new Date(now.getTime() - COUNTS_KEPT_FOR) } },
    }),
  ]);
  return {
    travelTimes: travelTimes.count,
    searches: searches.count,
    places: places.count,
    placeCards: placeCards.count,
    requestCounts: requestCounts.count,
  };
}
