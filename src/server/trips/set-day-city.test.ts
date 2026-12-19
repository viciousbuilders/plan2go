import { describe, expect, it } from "vitest";
import type { DayCity, DayPlan } from "@/core/model/day";
import type { Trip } from "@/core/model/trip";
import type { PlaceDetails, PlacesProvider } from "@/core/ports/places-provider";
import type { DayCityUpdate, TripRepository } from "../repositories/trip-repository";
import { setDayCity } from "./set-day-city";

const HANOI: DayCity = {
  providerPlaceId: "g-hanoi",
  name: "Hanoi",
  position: { lat: 21.0278, lng: 105.8342 },
  color: 0,
};

const HUE: PlaceDetails = {
  id: "g-hue",
  providerPlaceId: "g-hue",
  name: "Hue",
  address: null,
  position: { lat: 16.4637, lng: 107.5909 },
  openingHours: null,
  timeZone: null,
};

function day(id: string): DayPlan {
  return {
    id,
    date: "2026-09-07",
    timeZone: "Asia/Ho_Chi_Minh",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 9 * 60,
    stops: [],
    endTravelMode: "walk",
    city: HANOI,
  };
}

const TRIP: Trip = {
  id: "trip-1",
  slug: "amber-quay-4k7n2q9mrv",
  title: "Untitled trip",
  timeZone: "Asia/Ho_Chi_Minh",
  userId: null,
  centre: null,
  cityName: null,
  days: [day("day-1"), day("day-2")],
  revision: 0,
};

const REQUEST = {
  slug: TRIP.slug,
  editKeyHash: "b7f1c0d4e5a6",
  dayId: "day-1",
  providerPlaceId: "g-hue",
};

/** Holds the trip and its key, and keeps what was written to its days. */
function repository(): { readonly repository: TripRepository; readonly written: DayCityUpdate[] } {
  const written: DayCityUpdate[] = [];
  const unstubbed = (): Promise<never> =>
    Promise.reject(new Error("This stub only answers the city question."));
  return {
    written,
    repository: {
      findBySlug: () => Promise.resolve(TRIP),
      setDayCity: (update) => {
        written.push(update);
        return Promise.resolve({ status: "set" });
      },
      findEditKeyHash: () => Promise.resolve(REQUEST.editKeyHash),
      findRevision: unstubbed,
      findPlaceByProviderId: unstubbed,
      create: unstubbed,
      updateSettings: unstubbed,
      delete: unstubbed,
      addStop: unstubbed,
      setDayEndpoint: unstubbed,
      setDayStart: unstubbed,
      swapDays: unstubbed,
      clearDay: unstubbed,
      deleteDay: unstubbed,
      setLegMode: unstubbed,
      updateStop: unstubbed,
      removeStop: unstubbed,
      arrangeStops: unstubbed,
    },
  };
}

function answering(answer: () => Promise<PlaceDetails | null>): Pick<PlacesProvider, "details"> {
  return { details: answer };
}

describe("setDayCity", () => {
  it("moves the day, and the empty days after it, to the city as it was looked up", async () => {
    const { repository: trips, written } = repository();

    const result = await setDayCity(REQUEST, trips, answering(() => Promise.resolve(HUE)));

    expect(result).toEqual({
      status: "set",
      city: { providerPlaceId: "g-hue", name: "Hue", position: HUE.position },
      days: 2,
    });
    expect(written.map((update) => update.dayIds)).toEqual([["day-1", "day-2"]]);
  });

  it("turns a key that is not the trip's away before the city is paid for", async () => {
    const { repository: trips, written } = repository();
    const asked: string[] = [];

    const result = await setDayCity({ ...REQUEST, editKeyHash: "0123456789ab" }, trips, {
      details: (providerPlaceId) => {
        asked.push(providerPlaceId);
        return Promise.resolve(HUE);
      },
    });

    expect(result).toEqual({ status: "refused" });
    expect(asked).toEqual([]);
    expect(written).toEqual([]);
  });

  it("moves nothing while the provider does not answer, and says that is why", async () => {
    const { repository: trips, written } = repository();

    const result = await setDayCity(
      REQUEST,
      trips,
      answering(() => Promise.reject(new Error("Google Places answered 429 for one place."))),
    );

    expect(result).toMatchObject({ status: "unreachable" });
    expect(written).toEqual([]);
  });

  it("moves nothing to a city the provider does not know", async () => {
    const { repository: trips, written } = repository();

    const result = await setDayCity(REQUEST, trips, answering(() => Promise.resolve(null)));

    expect(result).toEqual({ status: "no-such-city" });
    expect(written).toEqual([]);
  });
});
