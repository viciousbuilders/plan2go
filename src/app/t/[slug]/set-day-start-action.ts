"use server";

import { z } from "zod";
import { MINUTES_PER_DAY } from "@/core/time/minutes";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { setDayStart } from "@/server/trips/set-day-start";
import type { SaveAnswer } from "./save-answer";
import { DAY_GONE, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

const setDayStartSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  dayId: z.string().min(1).max(40),
  startAtMinutes: z.number().int().min(0).max(MINUTES_PER_DAY - 1),
});

/**
 * The key out of the edit link is hashed here and checked inside the query that
 * finds the day, so nothing is written without one and no separate trip to the
 * database is spent asking. A day that is not there and a trip that is not
 * yours are deliberately given the same sentence: telling them apart turns this
 * into a way to test slugs.
 */
export async function setDayStartAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = setDayStartSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That time could not be read. Choose it again." };
  }

  const { editKey, ...rest } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const result = await setDayStart({ ...rest, editKeyHash }, prismaTripRepository);

  if (result.status === "refused") {
    return turnedAway(rest.slug, editKeyHash, DAY_GONE);
  }

  return written(rest.slug);
}
