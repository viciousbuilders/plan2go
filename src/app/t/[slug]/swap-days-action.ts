"use server";

import { z } from "zod";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { swapDays } from "@/server/trips/swap-days";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import type { SaveAnswer } from "./save-answer";
import { DAY_GONE, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

/** Two different days: a day let go on its own place was never sent. */
const swapSchema = z
  .object({
    slug: z.string().min(1).max(80),
    editKey: z.string().regex(EDIT_KEY_PATTERN),
    dayId: z.string().min(1).max(40),
    withDayId: z.string().min(1).max(40),
    /**
     * Where the two stood when the swap was asked for, so one asked for twice
     * is not swapped back (see swapDays).
     */
    from: z
      .object({
        day: z.number().int().min(0).max(MAX_TRIP_DAYS - 1),
        withDay: z.number().int().min(0).max(MAX_TRIP_DAYS - 1),
      })
      .optional(),
  })
  .refine((input) => input.dayId !== input.withDayId);

/**
 * Two days of the trip change places, each with everything on it.
 *
 * The key out of the edit link is hashed here and checked inside the query
 * that finds the days, so nothing moves without one. A day that is not there
 * and a trip that is not yours get the same sentence, because telling them
 * apart turns this into a way to test slugs.
 */
export async function swapDaysAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = swapSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That change could not be read. Try it again." };
  }

  const { editKey, from, ...rest } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const result = await swapDays(
    { ...rest, editKeyHash, ...(from === undefined ? {} : { from }) },
    prismaTripRepository,
  );

  if (result.status === "refused") {
    return turnedAway(rest.slug, editKeyHash, DAY_GONE);
  }

  return written(rest.slug);
}
