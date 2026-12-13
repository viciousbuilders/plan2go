"use server";

import { z } from "zod";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { clearDay } from "@/server/trips/clear-day";
import type { SaveAnswer } from "./save-answer";
import { DAY_GONE, takenOffAlready, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

const clearSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  dayId: z.string().min(1).max(40),
  /** The stops the question said come off, as many as a day was ever given. */
  stopsTakenOff: z.array(z.string().min(1).max(40)).max(200),
});

/** Said of a reset that would now take off a stop nobody said comes off. */
const PLANNED =
  "Stops were put on this day since, so it was not reset. Reset it again to see what comes off.";

/**
 * A day started over: its stops and its two ends come off, and it leaves at
 * 09:00 again. Only the stops the question said come off: a day planned on
 * since keeps what is on it.
 *
 * The key out of the edit link is hashed here and checked inside the query
 * that finds the day, so nothing changes without one. A day that is not there
 * and a trip that is not yours get the same sentence, because telling them
 * apart turns this into a way to test slugs.
 */
export async function clearDayAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = clearSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That change could not be read. Try it again." };
  }

  const { editKey, ...rest } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const result = await clearDay({ ...rest, editKeyHash }, prismaTripRepository);
  if (result.status === "refused") {
    return turnedAway(rest.slug, editKeyHash, DAY_GONE);
  }
  if (result.status === "planned") {
    return turnedAway(rest.slug, editKeyHash, PLANNED);
  }
  // Started over by this same ask before, its answer lost, and planned on
  // since: what was asked is done, for whoever holds the key.
  if (result.status === "already") {
    return takenOffAlready(rest.slug, editKeyHash);
  }

  return written(rest.slug);
}
