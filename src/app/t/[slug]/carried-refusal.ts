import type { RefusedChange } from "@/features/trip-settings/refused-note";

/**
 * What did not happen to a trip after its planner had left the page, for the
 * planner opened on it again to say: a deletion turned away once the page had
 * gone on to the front page. Held in the page's own memory, which going back
 * to the trip keeps, since its link is followed inside the page; a reload lets
 * go of it, as it does of the corner.
 */
const carried = new Map<string, RefusedChange>();

/** Kept for the trip's planner, the last one for a trip taking the place of any before it. */
export function carryRefusal(slug: string, refused: RefusedChange): void {
  carried.set(slug, refused);
}

/** What was kept for a trip's planner, or null. Only read, so it can be read as a page is drawn. */
export function carriedRefusal(slug: string): RefusedChange | null {
  return carried.get(slug) ?? null;
}

/** Lets go of what was kept for a trip's planner, once the planner has it. */
export function dropCarriedRefusal(slug: string): void {
  carried.delete(slug);
}
