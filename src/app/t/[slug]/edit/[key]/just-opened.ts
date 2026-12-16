/**
 * The word a new trip's edit link carries on its address for the moment after
 * the front page opens it (see create-trip-action.ts), so the planner says to
 * keep the link once, while the link is new and nothing has been planned yet.
 *
 * The planner takes the word back off as soon as it has read it, so the
 * address that is bookmarked, copied from the bar or loaded again is the edit
 * link alone, and asks nothing a second time.
 */
export const JUST_OPENED = "new";

/** The address a trip opened a moment ago is first drawn at. */
export function justOpenedPath(slug: string, key: string): string {
  return `/t/${slug}/edit/${key}?${JUST_OPENED}`;
}

/**
 * Takes the word off the address in the bar, in place, without a new entry in
 * the history: Back from the planner still goes to the front page.
 */
export function forgetJustOpened(): void {
  const address = new URL(window.location.href);
  if (!address.searchParams.has(JUST_OPENED)) {
    return;
  }
  address.searchParams.delete(JUST_OPENED);
  window.history.replaceState(null, "", `${address.pathname}${address.search}${address.hash}`);
}
