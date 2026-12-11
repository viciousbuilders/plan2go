/** While somebody is at the trip, or it has just been changed: often enough to see a change as it is made. */
export const BUSY_EVERY_MS = 3000;

/** How long after the last sign of anybody the trip is still taken to be busy. */
export const BUSY_FOR_MS = 2 * 60 * 1000;

/** After that, asked about more slowly, for whoever has it open on a screen to look at. */
export const QUIET_EVERY_MS = 10_000;

/**
 * And after this long with no sign of anybody, not asked about again until
 * there is one. A page left open on a screen nobody is at would otherwise ask
 * all night, and keep the database awake for an answer nobody reads.
 */
export const ASLEEP_AFTER_MS = 20 * 60 * 1000;

/**
 * How long until a page left open asks again whether the trip has been
 * changed, from how long it has been since the last sign of anybody: a press,
 * a key or a scroll on the page, the page coming back into view, or a change
 * coming in from somewhere else. Null for not until there is another sign.
 */
export function nextAskIn(sinceLastSignMs: number): number | null {
  if (sinceLastSignMs >= ASLEEP_AFTER_MS) {
    return null;
  }
  return sinceLastSignMs < BUSY_FOR_MS ? BUSY_EVERY_MS : QUIET_EVERY_MS;
}
