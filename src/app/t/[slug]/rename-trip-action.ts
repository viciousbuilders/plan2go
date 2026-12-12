"use server";

import { z } from "zod";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { renameTrip } from "@/server/trips/rename-trip";
import { tripTitleSchema } from "@/server/trips/trip-settings-input";
import type { SaveAnswer } from "./save-answer";
import { NOT_YOURS, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

const renameSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  title: tripTitleSchema,
});

/**
 * The trip's name on its own, as the planner saves it, from the name's field on
 * a desk and from a phone's Edit trip. The dates are never sent with it.
 *
 * The key out of the edit link is hashed here and checked inside the query that
 * finds the trip, so nothing is written without one. A trip that is not there
 * and a trip that is not yours get the same sentence, because telling them
 * apart turns this into a way to test slugs.
 */
export async function renameTripAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = renameSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      error:
        first?.path[0] === "title" ? first.message : "This trip could not be read. Reload the page.",
    };
  }

  const result = await renameTrip(
    {
      slug: parsed.data.slug,
      editKeyHash: hashEditKey(parsed.data.editKey),
      title: parsed.data.title,
    },
    prismaTripRepository,
  );

  if (result.status === "refused") {
    return { error: NOT_YOURS };
  }

  return written(parsed.data.slug);
}
