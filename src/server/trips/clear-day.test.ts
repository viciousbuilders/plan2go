import { describe, expect, it } from "vitest";
import type { DayPlan } from "@/core/model/day";
import type { Stop } from "@/core/model/stop";
import type { Trip } from "@/core/model/trip";
import type { DayClear, DayCleared, TripRepository } from "../repositories/trip-repository";
import { clearDay } from "./clear-day";

const NOT_STUBBED = "This stub only answers the clear question.";
const SLUG = "amber-quay-4k7n2q9mrv";
const HASH = "b7f1c0d4e5a6";

function stop(id: string): Stop {
  return {
    id,
    place: {
      id: `place-${id}`,
      providerPlaceId: `g-${id}`,
      name: id,
      address: null,
      position: { lat: -33.86, lng: 151.21 },
      openingHours: null,
    },
    stayMinutes: 60,
    travelMode: "walk",
    note: null,
  };
}

function day(id: string, stops: readonly Stop[]): DayPlan {
  return {
    id,
    date: "2026-12-01",
    timeZone: "Australia/Sydney",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 10 * 60,
    stops,
    endTravelMode: "walk",
    city: null,
  };
}

/** Holds a trip of two days, records each clear it is asked for, and answers with what it was told to. */
function repositoryAnswering(
  answer: DayCleared,
  days: readonly DayPlan[] = [day("d1", []), day("d2", [stop("zoo")])],
): {
  readonly repository: TripRepository;
  readonly clears: DayClear[];
} {
  const clears: DayClear[] = [];
  const unstubbed = (): Promise<never> => Promise.reject(new Error(NOT_STUBBED));
  const trip: Trip = {
    id: "trip-1",
    slug: SLUG,
    title: "Sydney",
    timeZone: "Australia/Sydney",
    userId: null,
    centre: null,
    cityName: null,
    days,
    revision: 0,
  };
  return {
    clears,
    repository: {
      findBySlug: (slug) => Promise.resolve(slug === SLUG ? trip : null),
      findEditKeyHash: unstubbed,
      findRevision: unstubbed,
      create: unstubbed,
      updateSettings: unstubbed,
      delete: unstubbed,
      findPlaceByProviderId: unstubbed,
      addStop: unstubbed,
      setDayEndpoint: unstubbed,
      setDayStart: unstubbed,
      setDayCity: unstubbed,
      swapDays: unstubbed,
      clearDay: (clear) => {
        clears.push(clear);
        return Promise.resolve(answer);
      },
      deleteDay: unstubbed,
      setLegMode: unstubbed,
      updateStop: unstubbed,
      removeStop: unstubbed,
      arrangeStops: unstubbed,
    },
  };
}

describe("clearDay", () => {
  it("starts the day over, leaving at the hour a new day leaves at", async () => {
    const { repository, clears } = repositoryAnswering({ status: "cleared" });
    const cleared = await clearDay(
      { slug: SLUG, editKeyHash: HASH, dayId: "d2", stopsTakenOff: ["zoo"] },
      repository,
    );
    expect(cleared).toEqual({ status: "cleared" });
    expect(clears).toEqual([{ slug: SLUG, editKeyHash: HASH, dayId: "d2", startAtMinutes: 9 * 60 }]);
  });

  it("keeps a day planned on since it was asked for, and writes nothing", async () => {
    const { repository, clears } = repositoryAnswering({ status: "cleared" }, [
      day("d1", []),
      day("d2", [stop("zoo"), stop("put-there-since")]),
    ]);

    expect(
      await clearDay({ slug: SLUG, editKeyHash: HASH, dayId: "d2", stopsTakenOff: ["zoo"] }, repository),
    ).toEqual({ status: "planned" });
    expect(clears).toEqual([]);
  });

  it("answers a reset it made already, sent again and planned on since, as done, writing nothing", async () => {
    // Started over the first time, its answer lost; a stop put on it since, somewhere else.
    const { repository, clears } = repositoryAnswering({ status: "cleared" }, [
      day("d1", []),
      day("d2", [stop("put-there-since")]),
    ]);

    expect(
      await clearDay({ slug: SLUG, editKeyHash: HASH, dayId: "d2", stopsTakenOff: ["zoo"] }, repository),
    ).toEqual({ status: "already" });
    expect(clears).toEqual([]);
  });

  it("turns away a reset told of no stops when a stop was put on the day since", async () => {
    const { repository, clears } = repositoryAnswering({ status: "cleared" }, [
      day("d1", []),
      day("d2", [stop("put-there-since")]),
    ]);

    expect(
      await clearDay({ slug: SLUG, editKeyHash: HASH, dayId: "d2", stopsTakenOff: [] }, repository),
    ).toEqual({ status: "planned" });
    expect(clears).toEqual([]);
  });

  it("refuses a day that is not on the trip, or a trip that is not there, and writes nothing", async () => {
    const { repository, clears } = repositoryAnswering({ status: "cleared" });

    expect(
      await clearDay({ slug: SLUG, editKeyHash: HASH, dayId: "elsewhere", stopsTakenOff: [] }, repository),
    ).toEqual({ status: "refused" });
    expect(
      await clearDay(
        { slug: "nobody-here-0000000000", editKeyHash: HASH, dayId: "d2", stopsTakenOff: [] },
        repository,
      ),
    ).toEqual({ status: "refused" });
    expect(clears).toEqual([]);
  });

  it("says what storage says when the key is not this trip's", async () => {
    const { repository } = repositoryAnswering({ status: "refused" });
    const cleared = await clearDay(
      { slug: SLUG, editKeyHash: "not-the-key", dayId: "d2", stopsTakenOff: ["zoo"] },
      repository,
    );
    expect(cleared).toEqual({ status: "refused" });
  });
});
