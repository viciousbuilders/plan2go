import { afterEach, describe, expect, it, vi } from "vitest";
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
};

const REQUEST = {
  slug: TRIP.slug,
  editKeyHash: "b7f1c0d4e5a6",
  dayId: "day-1",
  providerPlaceId: "g-hue",
};

/** Holds the trip, and keeps what was written to its days. */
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
      findEditKeyHash: unstubbed,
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
      moveStop: unstubbed,
      moveStopToDay: unstubbed,
    },
  };
}

function answering(answer: () => Promise<PlaceDetails | null>): Pick<PlacesProvider, "details"> {
  return { details: answer };
}

describe("setDayCity", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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

  it("moves nothing while the provider does not answer, and says that is why", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { repository: trips, written } = repository();

    const result = await setDayCity(
      REQUEST,
      trips,
      answering(() => Promise.reject(new Error("Google Places answered 429 for one place."))),
    );

    expect(result).toEqual({ status: "unreachable" });
    expect(written).toEqual([]);
  });

  it("moves nothing to a city the provider does not know", async () => {
    const { repository: trips, written } = repository();

    const result = await setDayCity(REQUEST, trips, answering(() => Promise.resolve(null)));

    expect(result).toEqual({ status: "no-such-city" });
    expect(written).toEqual([]);
  });
});
