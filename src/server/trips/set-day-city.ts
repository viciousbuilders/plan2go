import { colorsAfterMove } from "@/core/model/city-colors";
import type { DayId } from "@/core/model/day";
import type { LatLng } from "@/core/model/place";
import { cityRun } from "@/core/model/day-city";
import type { PlacesProvider } from "@/core/ports/places-provider";
import type { TripRepository } from "../repositories/trip-repository";
import { holdsKey } from "./holds-key";
import type { ProviderUnreachable } from "./look-up-place";
import { lookUpPlace } from "./look-up-place";

export interface SetDayCityRequest {
  readonly slug: string;
  /** The hash of the key out of the edit link. No key, no write. */
  readonly editKeyHash: string;
  readonly dayId: DayId;
  /** The city chosen, as the provider knows it. */
  readonly providerPlaceId: string;
}

/** The city the days are in now, as it was written to them. */
export interface CitySet {
  readonly providerPlaceId: string;
  readonly name: string;
  readonly position: LatLng;
}

export type SetDayCityResult =
  | { readonly status: "set"; readonly city: CitySet; readonly days: number }
  | { readonly status: "refused" }
  | { readonly status: "no-such-city" }
  /** The places provider did not answer, so no day was moved. */
  | ProviderUnreachable;

/**
 * Move a day to another city, and with it the days after it that were in the
 * same city as it and have nothing planned on them yet, up to the first that
 * was somewhere else or has a stop on it.
 *
 * The city is looked up rather than trusted from the page, so the map opens
 * where it actually is. The details are asked of whatever `places` is given,
 * which in the app reads our own table first, and a city chosen on the front
 * page or for another day will be in it. Nothing on the days moves: a stop is
 * a place, and it stays where it is.
 *
 * The trip is read first to know which days move, and the key is compared
 * with the trip's own beside it, so a made up one is turned away before the
 * city is paid for. Neither is the authorisation: that is the key checked
 * again inside the query that does the writing.
 */
export async function setDayCity(
  request: SetDayCityRequest,
  repository: TripRepository,
  places: Pick<PlacesProvider, "details">,
): Promise<SetDayCityResult> {
  const [trip, holds] = await Promise.all([
    repository.findBySlug(request.slug),
    holdsKey(request.slug, request.editKeyHash, repository),
  ]);
  const moving = trip === null ? [] : cityRun(trip.days, request.dayId);
  if (!holds || moving.length === 0) {
    return { status: "refused" };
  }

  const looked = await lookUpPlace(
    // A trip keeps its own copy of its stops, and none of its cities.
    null,
    { providerPlaceId: request.providerPlaceId, session: null },
    places,
  );
  if (looked.status === "no-such-place") {
    return { status: "no-such-city" };
  }
  if (looked.status === "unreachable") {
    return looked;
  }
  const city = looked.place;

  const providerPlaceId = city.providerPlaceId ?? request.providerPlaceId;
  const set: CitySet = { providerPlaceId, name: city.name, position: city.position };
  const written = await repository.setDayCity({
    slug: request.slug,
    editKeyHash: request.editKeyHash,
    dayIds: moving,
    city: set,
    colors: colorsAfterMove(trip?.days ?? [], request.dayId, { providerPlaceId, name: city.name }),
  });

  return written.status === "set"
    ? { status: "set", city: set, days: moving.length }
    : { status: "refused" };
}
