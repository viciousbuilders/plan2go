"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { createGooglePlacesProvider } from "@/adapters/places/google-places";
import { reportFailure } from "@/app/report-failure";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prepareCitiesToVisit } from "@/server/places/cities-to-visit";
import { googleMapsApiKey } from "@/server/places/google-key";
import { placeDetailsFor } from "@/server/places/place-details";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { PLACE_LOOK_UP_FAILED } from "@/server/trips/look-up-place";
import type { CitySet } from "@/server/trips/set-day-city";
import { setDayCity } from "@/server/trips/set-day-city";
import { DAY_GONE, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";

/**
 * Why the day did not move, or the city it is in now, so the pill can say it
 * and search near it before the page catches up.
 */
export type DayCityState =
  | { readonly error: string }
  | {
      readonly error: null;
      readonly city: CitySet;
      /** The count the trip had reached once it was written (see SaveAnswer). */
      readonly revision?: number;
    };

const citySchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  dayId: z.string().min(1).max(40),
  providerPlaceId: z.string().min(1).max(300),
});

/**
 * The city a day is in, and the empty days after it in the same city.
 *
 * The key out of the edit link is hashed here, checked before the city is
 * looked up, so nothing is paid for without one, and checked again inside the
 * query that writes, so nothing moves without one. A day that is not there and
 * a trip that is not yours get the same sentence, because telling them apart
 * turns this into a way to test slugs.
 */
export async function setDayCityAction(input: unknown): Promise<DayCityState> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }

  const parsed = citySchema.safeParse(input);
  if (!parsed.success) {
    return { error: "That city could not be read. Search for it again." };
  }

  const apiKey = googleMapsApiKey();
  if (apiKey === null) {
    return { error: "Place search is not switched on for this server." };
  }

  const { editKey, ...rest } = parsed.data;
  const editKeyHash = hashEditKey(editKey);
  const places = createGooglePlacesProvider({ apiKey });
  const result = await setDayCity(
    { ...rest, editKeyHash },
    prismaTripRepository,
    { details: (id, session) => placeDetailsFor(id, places, session) },
  );

  if (result.status === "no-such-city") {
    return { error: "That city could not be found. Search for it again." };
  }
  if (result.status === "unreachable") {
    reportFailure(PLACE_LOOK_UP_FAILED, result.cause);
    return {
      error: "Could not reach the place service, so the city was not changed. Try again in a moment.",
    };
  }
  if (result.status === "refused") {
    return turnedAway(rest.slug, editKeyHash, DAY_GONE);
  }

  // The cities worth going to from where the day is now, worked out after
  // the answer has gone, so the picker opened next on this day finds them
  // waiting rather than waiting for them.
  const asked = await headers();
  const movedTo = result.city.providerPlaceId;
  after(() => prepareCitiesToVisit(asked, movedTo, places));

  const { revision } = await written(rest.slug);
  return { error: null, city: result.city, ...(revision === undefined ? {} : { revision }) };
}
