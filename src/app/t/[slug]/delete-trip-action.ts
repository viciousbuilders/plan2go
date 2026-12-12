"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { deleteTrip } from "@/server/trips/delete-trip";
import { saveRefusal } from "./save-refusal";

/**
 * What became of a trip asked to be deleted. Never shown in words: the planner
 * has gone to the front page by the time it comes, and only asks again.
 */
export interface DeleteTripAnswer {
  /**
   * "refused" is a trip not there, or not the asker's to delete: one answer
   * for both, since telling them apart turns this into a way to test slugs.
   * To whoever held the trip's key a moment ago, it can only mean it is gone
   * already. "failed" says nothing of whose it is: too many changes from the
   * connection, or an ask that could not be read.
   */
  readonly status: "deleted" | "refused" | "failed";
}

const deleteTripSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
});

/**
 * Removes the trip the browser is looking at. The slug goes with it, so the
 * link stops resolving and anyone still holding it is told there is no trip
 * there.
 *
 * The planner has gone to the front page by the time this answers, so it
 * answers rather than sending anyone anywhere, and the planner asks again
 * while it is told the trip was not deleted.
 *
 * The key out of the edit link is checked inside the query that finds the trip,
 * so nothing is deleted without one and no separate trip to the database is
 * spent asking.
 */
export async function deleteTripAction(input: unknown): Promise<DeleteTripAnswer> {
  if ((await saveRefusal()) !== null) {
    return { status: "failed" };
  }

  const parsed = deleteTripSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "failed" };
  }

  const result = await deleteTrip(
    {
      slug: parsed.data.slug,
      editKeyHash: hashEditKey(parsed.data.editKey),
    },
    prismaTripRepository,
  );

  if (result.status === "refused") {
    return { status: "refused" };
  }

  revalidatePath(`/t/${parsed.data.slug}`, "layout");
  return { status: "deleted" };
}
