import { revalidatePath } from "next/cache";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { holdsKey } from "@/server/trips/holds-key";

/** What a change to a trip is answered with. */
export interface SaveAnswer {
  /** Why the change was turned away, or null once it is written. */
  readonly error: string | null;
  /**
   * The count the trip had reached once the change was written (see
   * Trip.revision), so the planner can tell the first page that holds it from
   * one drawn before it, for someone else's change say. Left out of a change
   * turned away.
   */
  readonly revision?: number;
}

/** Said of a change sent with a key that is not the trip's. */
export const NOT_YOURS =
  "This trip is not yours to change. Ask whoever sent you the link to change it, or start your own trip.";

/** Said of a change to a stop taken off the trip after the change was asked for. */
export const STOP_GONE = "That place was taken off the trip in the meantime.";

/** Said of a change to a day taken off the trip after the change was asked for. */
export const DAY_GONE = "That day was taken off the trip in the meantime.";

/**
 * A change written: the trip's pages drawn again in this same answer, and the
 * count the trip has reached, which is the change's own or later.
 */
export async function written(slug: string): Promise<SaveAnswer> {
  revalidatePath(`/t/${slug}`, "layout");
  const revision = await prismaTripRepository.findRevision(slug);
  return revision === null ? { error: null } : { error: null, revision };
}

/**
 * A change storage turned away, said as why: the trip is not the asker's, or it
 * is, and what the change was about has gone from it since, taken off in
 * another window, by someone else holding the link or by an assistant. `gone`
 * is what is said then. Only whoever holds the key is told the second, and
 * they hold the trip already.
 */
export async function turnedAway(
  slug: string,
  editKeyHash: string,
  gone: string,
  notYours: string = NOT_YOURS,
): Promise<{ readonly error: string }> {
  return { error: (await holdsKey(slug, editKeyHash, prismaTripRepository)) ? gone : notYours };
}

/**
 * A change taking something off the trip, turned away because it is not
 * there: taken off already, by this same ask sent again after its answer was
 * lost, or by someone else first. Either way it is off, which is what was
 * asked, so for whoever holds the key it is written.
 */
export async function takenOffAlready(slug: string, editKeyHash: string): Promise<SaveAnswer> {
  return (await holdsKey(slug, editKeyHash, prismaTripRepository))
    ? written(slug)
    : { error: NOT_YOURS };
}
