"use server";

import { z } from "zod";
import { createGooglePlacesProvider } from "@/adapters/places/google-places";
import { reportFailure } from "@/app/report-failure";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { googleMapsApiKey } from "@/server/places/google-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { PLACE_LOOK_UP_FAILED } from "@/server/trips/look-up-place";
import { setDayEndpoint } from "@/server/trips/set-day-endpoint";
import { travelProviderFor } from "./travel";
import type { SaveAnswer } from "./save-answer";
import { DAY_GONE, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

const endpointSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  dayId: z.string().min(1).max(40),
  which: z.enum(["start", "end"]),
  /** Null takes the point off the day again. */
  providerPlaceId: z.string().min(1).max(300).nullable(),
  session: z.string().max(64).nullable(),
});

/**
 * Where a day begins or finishes.
 *
 * The key out of the edit link is hashed here, checked before a place is looked
 * up, so nothing is paid for without one, and checked again inside the query
 * that finds the day, so nothing is written without one. A day that is not there
 * and a trip that is not yours are given the same sentence on purpose: telling
 * them apart would turn this into a way to test slugs.
 */
export async function setDayEndpointAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = endpointSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That place could not be read. Search again." };
  }

  const apiKey = googleMapsApiKey();
  if (apiKey === null) {
    return { error: "Place search is not switched on for this server." };
  }

  const { editKey, ...rest } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const result = await setDayEndpoint(
    { ...rest, editKeyHash },
    prismaTripRepository,
    createGooglePlacesProvider({ apiKey }),
    travelProviderFor,
  );

  if (result.status === "no-such-place") {
    return { error: "That place could not be found. Search for it again." };
  }
  if (result.status === "unreachable") {
    reportFailure(PLACE_LOOK_UP_FAILED, result.cause);
    return {
      error: "Could not reach the place service, so the day was not changed. Try again in a moment.",
    };
  }
  if (result.status === "refused") {
    return turnedAway(rest.slug, editKeyHash, DAY_GONE);
  }

  return written(rest.slug);
}
