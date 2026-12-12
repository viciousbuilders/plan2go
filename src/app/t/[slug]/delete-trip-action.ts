"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { deleteTrip } from "@/server/trips/delete-trip";
import { saveRefusal } from "./save-refusal";

/** What became of a trip asked to be deleted. */
export type DeleteTripAnswer =
  | { readonly status: "deleted" }
  /**
   * Not there, or not the asker's to delete: one answer for both, since
   * telling them apart turns this into a way to test slugs. To whoever held
   * the trip's key a moment ago, it can only mean it is gone already.
   */
  | { readonly status: "refused"; readonly error: string }
  /** Not deleted for a reason that says nothing of whose it is: too many saves, or an ask that could not be read. */
  | { readonly status: "failed"; readonly error: string };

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
 * answers rather than sending anyone anywhere: a trip that was not deleted is
 * opened again by the planner, to say so.
 *
 * The key out of the edit link is checked inside the query that finds the trip,
 * so nothing is deleted without one and no separate trip to the database is
 * spent asking.
 */
export async function deleteTripAction(input: unknown): Promise<DeleteTripAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { status: "failed", error: refusal };
  }

  const parsed = deleteTripSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "failed", error: "This trip could not be read. Reload the page." };
  }

  const result = await deleteTrip(
    {
      slug: parsed.data.slug,
      editKeyHash: hashEditKey(parsed.data.editKey),
    },
    prismaTripRepository,
  );

  if (result.status === "refused") {
    return {
      status: "refused",
      error:
        "This trip is not yours to delete. Ask whoever sent you the link to delete it, or start your own trip.",
    };
  }

  revalidatePath(`/t/${parsed.data.slug}`, "layout");
  return { status: "deleted" };
}
