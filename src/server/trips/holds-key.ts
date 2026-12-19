import { editKeyHashMatches } from "../ownership/edit-key";
import type { TripRepository } from "../repositories/trip-repository";

/**
 * Whether the hash of a key is the one this trip keeps.
 *
 * For a change turned away, to tell a trip that is not the asker's from one
 * that is, where what the change was about has gone from it since: a stop
 * taken off in another window, by someone else holding the link, or by an
 * assistant. And for a change sent twice, to tell one already made from one
 * that may not be made. Only whoever holds the key is told which, and they
 * hold the trip already, so nothing is learnt by it that the key did not give.
 *
 * And for a change with a place to look up, before the lookup is paid for.
 * The write that follows checks the key again, and that is what authorises it.
 */
export async function holdsKey(
  slug: string,
  editKeyHash: string,
  repository: Pick<TripRepository, "findEditKeyHash">,
): Promise<boolean> {
  const stored = await repository.findEditKeyHash(slug);
  return stored !== null && editKeyHashMatches(editKeyHash, stored);
}
