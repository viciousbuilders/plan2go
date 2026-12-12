import { DEFAULT_START_AT_MINUTES } from "@/core/model/day";
import type { TripRepository } from "../repositories/trip-repository";

export interface RenameTripRequest {
  readonly slug: string;
  /** The hash of the key out of the edit link. No key, no write. */
  readonly editKeyHash: string;
  /** Checked and trimmed already, by the schema every name is checked by. */
  readonly title: string;
}

export type TripRenamed = { readonly status: "renamed" } | { readonly status: "refused" };

/**
 * Gives a trip another name, and changes nothing else about it.
 *
 * The planner shows a name before it is saved, keeps it in the tab while the
 * connection is down and sends it again once it is back, so the name is sent
 * on its own: sent with the dates the page had then, it would put back dates
 * changed somewhere else in the meantime. The trip's dates and its number of
 * days are read here instead, as they are now, and written back as they are,
 * through the same write as the settings form, as adding a day is.
 *
 * The trip is read first only for what the write needs said back to it. It is
 * not the authorisation: that is the key, checked inside the query that does
 * the writing.
 */
export async function renameTrip(
  request: RenameTripRequest,
  repository: TripRepository,
): Promise<TripRenamed> {
  const trip = await repository.findBySlug(request.slug);
  const first = trip?.days[0];
  if (trip === undefined || trip === null || first === undefined) {
    return { status: "refused" };
  }

  const updated = await repository.updateSettings({
    slug: request.slug,
    editKeyHash: request.editKeyHash,
    title: request.title,
    startDate: first.date,
    dayCount: trip.days.length,
    startAtMinutes: DEFAULT_START_AT_MINUTES,
  });

  return updated.status === "updated" ? { status: "renamed" } : { status: "refused" };
}
