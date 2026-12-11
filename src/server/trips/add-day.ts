import type { DayId } from "@/core/model/day";
import type { SettingsUpdated, TripRepository } from "../repositories/trip-repository";
import { DEFAULT_START_AT_MINUTES } from "@/core/model/day";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import { holdsKey } from "./holds-key";

export interface AddDayRequest {
  readonly slug: string;
  /** The hash of the key out of the edit link. No key, no write. */
  readonly editKeyHash: string;
  /**
   * What the new day is to be known by, from a planner that named the day it
   * asked for, so the same day asked for twice is one day. Left out, storage
   * names it.
   */
  readonly dayId?: DayId;
}

export type DayAdded =
  | { readonly status: "added" }
  | { readonly status: "refused" }
  | { readonly status: "too-long" };

/**
 * Puts one more empty day on the end of a trip.
 *
 * A trip is stored as a first day and a count, so this is the count plus one:
 * nothing already on the trip moves, and the new day inherits the hour the
 * others begin at. It goes through the same write as the settings form, so
 * there is one way days come and go rather than two that could disagree.
 *
 * The trip is read first only for what the write needs said back to it, the
 * name and the first day. It is not the authorisation: that is the key, and it
 * is checked inside the query that does the writing.
 *
 * A day named by the planner that is on the trip already was added by the
 * same ask, sent again because its answer never came back, and is answered as
 * added once the key is known to be the trip's.
 */
export async function addDay(
  request: AddDayRequest,
  repository: TripRepository,
): Promise<DayAdded> {
  const trip = await repository.findBySlug(request.slug);
  const first = trip?.days[0];
  if (trip === undefined || trip === null || first === undefined) {
    return { status: "refused" };
  }

  if (request.dayId !== undefined && trip.days.some((day) => day.id === request.dayId)) {
    return (await holdsKey(request.slug, request.editKeyHash, repository))
      ? { status: "added" }
      : { status: "refused" };
  }

  const dayCount = trip.days.length + 1;
  if (dayCount > MAX_TRIP_DAYS) {
    return { status: "too-long" };
  }

  const updated: SettingsUpdated = await repository.updateSettings({
    slug: request.slug,
    editKeyHash: request.editKeyHash,
    title: trip.title,
    startDate: first.date,
    dayCount,
    startAtMinutes: DEFAULT_START_AT_MINUTES,
    ...(request.dayId === undefined ? {} : { addedDayIds: [request.dayId] }),
  });

  return updated.status === "updated" ? { status: "added" } : { status: "refused" };
}
