import type { RateLimitPolicy } from "../rate-limit/window";

/** What the maps drawn for a connection are counted under, in a preview and in a file alike. */
export const MAP_ROUTE = "map-static";

/**
 * How many maps one connection may have drawn in a day.
 *
 * Each is paid for and none is kept, so this is the most a connection can
 * spend on them. Counted by the map, since one file can hold sixty, and over
 * the day, since what is allowed every minute adds up all day long. The longest
 * file there is takes sixty and its preview sixty more, so this is that trip
 * exported five times over, and an ordinary trip more often than anyone prints
 * one.
 */
export const MAP_POLICY: RateLimitPolicy = { windowSeconds: 86_400, maxRequests: 600 };

/** What is said once a connection has had them all, whichever way it asked. */
export const MAPS_USED_UP = {
  error: "Too many maps drawn for this connection today.",
  action: "Export without the map, or try again tomorrow.",
} as const;
