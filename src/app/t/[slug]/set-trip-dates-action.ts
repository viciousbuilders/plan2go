"use server";

import { z } from "zod";
import { MAX_STOPS_PER_DAY } from "@/core/model/day";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { setTripDates } from "@/server/trips/set-trip-dates";
import { tripDatesSchema } from "@/server/trips/trip-settings-input";
import type { SaveAnswer } from "./save-answer";
import { NOT_YOURS, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

const datesSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  dates: tripDatesSchema,
  /**
   * What the days added at the end are to be known by, chosen by the planner,
   * so the same dates sent twice, their answer lost on the way back, add the
   * days once. Random and of a shape storage never gives one.
   */
  addedDayIds: z.array(z.uuid()).max(MAX_TRIP_DAYS),
  /**
   * The stops on the days the dates take off, which whoever chose them was
   * told go with them. As many as the days a trip runs to can hold.
   */
  stopsTakenOff: z
    .array(z.string().min(1).max(40))
    .max(MAX_TRIP_DAYS * MAX_STOPS_PER_DAY),
});

/** Said of dates that would now take a stop off the trip that nobody said goes with them. */
const PLANNED =
  "Stops were put on the days these dates take off, so the dates were not changed. Choose them again to see what they take off.";

/**
 * The trip's first and last day on their own, as the planner sends them, with
 * the stops they take off the trip. The name is never sent with them.
 *
 * The key out of the edit link is hashed here and checked inside the query that
 * finds the trip, so nothing is written without one. A trip that is not there
 * and a trip that is not yours get the same sentence, because telling them
 * apart turns this into a way to test slugs.
 */
export async function setTripDatesAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = datesSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      error:
        first?.path[0] === "dates" ? first.message : "This trip could not be read. Reload the page.",
    };
  }

  const { slug, editKey, dates, addedDayIds, stopsTakenOff } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const result = await setTripDates(
    {
      slug,
      editKeyHash,
      startDate: dates.startDate,
      endDate: dates.endDate,
      addedDayIds,
      stopsTakenOff,
    },
    prismaTripRepository,
  );

  if (result.status === "planned") {
    return turnedAway(slug, editKeyHash, PLANNED);
  }
  if (result.status === "refused") {
    return { error: NOT_YOURS };
  }

  return written(slug);
}
