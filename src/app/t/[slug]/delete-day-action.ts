"use server";

import { z } from "zod";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { deleteDay } from "@/server/trips/delete-day";
import type { SaveAnswer } from "./save-answer";
import { takenOffAlready, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

const deleteSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  dayId: z.string().min(1).max(40),
  /** The stops the question said go with the day, as many as a day was ever given. */
  stopsTakenOff: z.array(z.string().min(1).max(40)).max(200),
});

/** Said of a deletion that would now take off a stop nobody said goes with the day. */
const PLANNED =
  "Stops were put on this day since, so it was not deleted. Delete it again to see what goes with it.";

/**
 * A day taken off the trip, with everything on it, and every day after it
 * moved up a place, onto the date before. Only with the stops the question
 * said go with it: a day planned on since stays.
 *
 * The key out of the edit link is hashed here and checked inside the query
 * that finds the day, so nothing goes without one. A day that is not there
 * and a trip that is not yours get the same sentence, because telling them
 * apart turns this into a way to test slugs.
 */
export async function deleteDayAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That change could not be read. Try it again." };
  }

  const { editKey, ...rest } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const result = await deleteDay({ ...rest, editKeyHash }, prismaTripRepository);
  if (result.status === "only-day") {
    return {
      error:
        "This is the trip's only day, and a trip keeps at least one. Reset the day to start it over, or delete the whole trip from the trip's menu.",
    };
  }
  // A day that is not there was taken off already: by this same ask sent
  // again, its answer lost on the way back, or by someone else first.
  if (result.status === "refused") {
    return takenOffAlready(rest.slug, editKeyHash);
  }
  if (result.status === "planned") {
    return turnedAway(rest.slug, editKeyHash, PLANNED);
  }

  return written(rest.slug);
}
