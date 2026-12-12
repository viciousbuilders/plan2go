import type { DayId } from "@/core/model/day";
import { DEFAULT_START_AT_MINUTES } from "@/core/model/day";
import { daysBetween } from "@/core/time/zoned";
import type { TripRepository } from "../repositories/trip-repository";

export interface SetTripDatesRequest {
  readonly slug: string;
  /** The hash of the key out of the edit link. No key, no write. */
  readonly editKeyHash: string;
  /** Checked already, by the schema the trip's dates are always checked by. */
  readonly startDate: string;
  readonly endDate: string;
  /**
   * What the days the new dates add at the end are to be known by, as the
   * planner named them, in order. A day past the last of them is named by
   * storage.
   */
  readonly addedDayIds: readonly DayId[];
}

export type TripDatesSet =
  | { readonly status: "set" }
  | { readonly status: "refused" }
  /** Days with stops on them would come off the trip, which these dates may not do. */
  | { readonly status: "planned" };

/**
 * Moves the trip to other dates, and changes nothing else about it.
 *
 * The planner shows new dates before they are saved, so they are sent on
 * their own, without the name the page had then, which could have been
 * changed somewhere else since. The name is read here instead, as it is now,
 * and written back as it is, through the same write as the settings form.
 *
 * Dates sent this way never take a day with stops on it off the trip: the
 * planner asks first for that, and saves it through the form. Stops put on
 * such a day since the dates were chosen keep it, and the dates are turned
 * away.
 *
 * The trip is read first only for what the write needs said back to it. It is
 * not the authorisation: that is the key, checked inside the query that does
 * the writing.
 */
export async function setTripDates(
  request: SetTripDatesRequest,
  repository: TripRepository,
): Promise<TripDatesSet> {
  const trip = await repository.findBySlug(request.slug);
  if (trip === null) {
    return { status: "refused" };
  }

  const dayCount = daysBetween(request.startDate, request.endDate) + 1;
  if (trip.days.slice(dayCount).some((day) => day.stops.length > 0)) {
    return { status: "planned" };
  }

  const updated = await repository.updateSettings({
    slug: request.slug,
    editKeyHash: request.editKeyHash,
    title: trip.title,
    startDate: request.startDate,
    dayCount,
    startAtMinutes: DEFAULT_START_AT_MINUTES,
    addedDayIds: request.addedDayIds,
  });

  return updated.status === "updated" ? { status: "set" } : { status: "refused" };
}
