import type { DayId } from "@/core/model/day";
import { DEFAULT_START_AT_MINUTES } from "@/core/model/day";
import type { StopId } from "@/core/model/stop";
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
  /**
   * The stops on the days the new dates take off, as the planner had them
   * when the dates were chosen: the ones whoever chose them was told go with
   * the days.
   */
  readonly stopsTakenOff: readonly StopId[];
}

export type TripDatesSet =
  | { readonly status: "set" }
  | { readonly status: "refused" }
  /** A stop nobody was told about is on a day these dates would take off. */
  | { readonly status: "planned" };

/**
 * Moves the trip to other dates, and changes nothing else about it.
 *
 * The planner shows new dates before they are saved, so they are sent on
 * their own, without the name the page had then, which could have been
 * changed somewhere else since. The name is read here instead, as it is now,
 * and written back as it is, in the one write that changes a trip's name, its
 * dates and its days.
 *
 * Dates that come to fewer days take the last days off with whatever is on
 * them, and the planner says which stops go before they are saved. They are
 * sent with those stops, since they can wait to be sent, while the connection
 * is down say, and a stop put on one of those days in the meantime, in
 * another window or by an assistant, was never said to go. Then the day keeps
 * it, and the dates are turned away.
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
  const told = new Set(request.stopsTakenOff);
  if (trip.days.slice(dayCount).some((day) => day.stops.some((stop) => !told.has(stop.id)))) {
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
