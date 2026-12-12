import type { DayId } from "@/core/model/day";
import { DEFAULT_START_AT_MINUTES } from "@/core/model/day";
import type { StopId } from "@/core/model/stop";
import type { DayCleared, TripRepository } from "../repositories/trip-repository";

export interface ClearDayRequest {
  readonly slug: string;
  /** The hash of the key out of the edit link. No key, no write. */
  readonly editKeyHash: string;
  readonly dayId: DayId;
  /**
   * The stops on the day as whoever started it over was told they come off:
   * the planner's question, or an assistant's read of the day.
   */
  readonly stopsTakenOff: readonly StopId[];
}

export type DayStartedOver =
  | DayCleared
  /** A stop nobody was told about is on the day, which keeps it, and is not started over. */
  | { readonly status: "planned" };

/**
 * Starts a day over. Every stop on it comes off, with its time there and its
 * note, its start and end points come off, and it leaves again at the hour a
 * new day leaves at. It stays in its city and in its place in the trip, so no
 * other day moves or changes.
 *
 * It takes off only the stops it was told to. The planner shows a day started
 * over before it is saved, and the reset can wait to be sent, while the
 * connection is down say, and a stop put on the day in the meantime, in
 * another window or by an assistant, was never said to go. Then the day keeps
 * it, and is not started over.
 *
 * The trip is read first only for what is on the day. It is not the
 * authorisation: that is the key, checked inside the query that finds the day,
 * so a day on a trip that is not yours is refused the same way as a day that
 * is not there.
 */
export async function clearDay(
  request: ClearDayRequest,
  repository: TripRepository,
): Promise<DayStartedOver> {
  const trip = await repository.findBySlug(request.slug);
  const day = trip?.days.find((one) => one.id === request.dayId);
  if (day === undefined) {
    return { status: "refused" };
  }
  const told = new Set(request.stopsTakenOff);
  if (day.stops.some((stop) => !told.has(stop.id))) {
    return { status: "planned" };
  }

  return repository.clearDay({
    slug: request.slug,
    editKeyHash: request.editKeyHash,
    dayId: request.dayId,
    startAtMinutes: DEFAULT_START_AT_MINUTES,
  });
}
