"use server";

import { z } from "zod";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { addDay } from "@/server/trips/add-day";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import type { SaveAnswer } from "./save-answer";
import { NOT_YOURS, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

const addDaySchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  /**
   * What the new day is to be known by, chosen by the planner, so the same day
   * asked for twice, its answer lost on the way back, is one day. Random and
   * of a shape storage never gives one, so it is nobody else's.
   */
  dayId: z.uuid().optional(),
});

/**
 * The key out of the edit link is hashed here and checked inside the query that
 * finds the trip, so nothing is written without one. A trip that is not there
 * and a trip that is not yours get the same sentence, because telling them
 * apart turns this into a way to test slugs.
 */
export async function addDayAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = addDaySchema.safeParse(input);
  if (!parsed.success) {
    return { error: "This trip could not be read. Reload the page." };
  }

  const result = await addDay(
    {
      slug: parsed.data.slug,
      editKeyHash: hashEditKey(parsed.data.editKey),
      ...(parsed.data.dayId === undefined ? {} : { dayId: parsed.data.dayId }),
    },
    prismaTripRepository,
  );

  if (result.status === "too-long") {
    return { error: `A trip runs to ${String(MAX_TRIP_DAYS)} days at most.` };
  }
  if (result.status === "refused") {
    return { error: NOT_YOURS };
  }

  return written(parsed.data.slug);
}
