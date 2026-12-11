"use server";

import { z } from "zod";
import { createGooglePlacesProvider } from "@/adapters/places/google-places";
import { reportFailure } from "@/app/report-failure";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { googleMapsApiKey } from "@/server/places/google-key";
import { placeDetailsFor } from "@/server/places/place-details";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { addStopFromSearch } from "@/server/trips/add-stop";
import { PLACE_LOOK_UP_FAILED } from "@/server/trips/look-up-place";
import { DAY_FULL_FOR_PLACE } from "./day-full";
import type { SaveAnswer } from "./save-answer";
import { DAY_GONE, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";
import { travelProviderFor } from "./travel";

const addStopSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  dayId: z.string().min(1).max(40),
  /**
   * What the stop is to be known by, chosen by the planner, which is showing
   * it on the day by now and may be asking for it to be moved or noted next.
   * Random and of a shape storage never gives one, so it is nobody else's.
   */
  stopId: z.uuid(),
  providerPlaceId: z.string().min(1).max(300),
  session: z.string().max(64).nullable(),
});

/**
 * The key out of the edit link is hashed here and checked inside the query that finds the day, so nothing is
 * written without one and no separate trip to the database is spent asking. A
 * day that is not there and a trip that is not yours are given the same
 * sentence by anyone without the key: telling them apart turns this into a way
 * to test slugs. Whoever holds the key is told the day has gone since.
 *
 * The same place asked for twice under the same stop, its answer lost on the
 * way back, is added once (see addStopFromSearch).
 */
export async function addStopAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = addStopSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That place could not be read. Search again." };
  }

  const apiKey = googleMapsApiKey();
  if (apiKey === null) {
    return { error: "Place search is not switched on for this server." };
  }

  const { editKey, ...rest } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const google = createGooglePlacesProvider({ apiKey });
  // A place is looked at before it is added, and the look leaves a row in
  // our own table, so the add reads the place from there rather than paying
  // the provider for the same answer twice.
  const provider = {
    ...google,
    details: (providerPlaceId: string, session: string | null) =>
      placeDetailsFor(providerPlaceId, google, session),
  };
  const result = await addStopFromSearch(
    { ...rest, editKeyHash },
    prismaTripRepository,
    provider,
    // Warmed with the day's legs in one read, and writing each new answer
    // before handing it back: the page drawn again in this same reply reads
    // the table for what was paid for here.
    travelProviderFor,
  );

  if (result.status === "no-such-place") {
    return { error: "That place could not be found. Search for it again." };
  }
  if (result.status === "unreachable") {
    reportFailure(PLACE_LOOK_UP_FAILED, result.cause);
    return {
      error: "Could not reach the place service, so the place was not added. Try again in a moment.",
    };
  }
  if (result.status === "day-full") {
    return { error: DAY_FULL_FOR_PLACE };
  }
  if (result.status === "refused") {
    return turnedAway(
      rest.slug,
      editKeyHash,
      DAY_GONE,
      "This trip is not yours to change. Ask whoever sent you the link to add it, or start your own trip.",
    );
  }

  return written(rest.slug);
}
