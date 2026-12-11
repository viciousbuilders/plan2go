/**
 * Built once. The table behind Intl.supportedValuesOf is walked on every call.
 *
 * With UTC, which the table leaves out and every date function takes: it is
 * what a server set to no zone in particular says it is in, Vercel's and the
 * checks' among them, and what a trip opens in when nothing better is known.
 */
const supported = new Set([...Intl.supportedValuesOf("timeZone"), "UTC"]);

/** Set by Vercel from the caller's address. Absent everywhere else. */
const GEO_TIME_ZONE_HEADER = "x-vercel-ip-timezone";

export function isSupportedTimeZone(value: string): boolean {
  return supported.has(value);
}

/**
 * The zone a trip opens in. A traveller planning a holiday is usually not in
 * the place they are planning, so this is only an opening guess and the trip
 * details are where it gets corrected: where the request came from, and
 * failing that where the server is.
 */
export function openingTimeZone(headers: Headers): string {
  const geo = headers.get(GEO_TIME_ZONE_HEADER);
  if (geo !== null && isSupportedTimeZone(geo)) {
    return geo;
  }
  const server = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isSupportedTimeZone(server) ? server : "UTC";
}
