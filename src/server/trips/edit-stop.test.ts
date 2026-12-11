import { describe, expect, it } from "vitest";
import type { DayEndpoint, DayPlan } from "@/core/model/day";
import type { LegResolution, TravelRequest } from "@/core/model/leg";
import type { Place } from "@/core/model/place";
import type { Stop } from "@/core/model/stop";
import type { DayOrder } from "@/core/model/stop-order";
import type { Trip } from "@/core/model/trip";
import type {
  LegModeUpdate,
  StopsArranged,
  StopsArrangement,
  TripRepository,
} from "../repositories/trip-repository";
import { arrangeStops, moveStop } from "./edit-stop";
import type { TravelFor } from "./leg-modes";

const NOT_STUBBED = "This stub only answers putting stops in order.";

const SLUG = "amber-quay-4k7n2q9mrv";
const HASH = "b7f1c0d4e5a6";

function place(id: string): Place {
  return {
    id,
    providerPlaceId: null,
    name: id,
    address: null,
    position: { lat: 21.0278, lng: 105.8342 },
    openingHours: null,
  };
}

function stop(id: string): Stop {
  return { id, place: place(id), stayMinutes: 60, travelMode: "walk", note: null };
}

const HOTEL: DayEndpoint = { place: place("hotel") };

function day(id: string, stops: readonly Stop[], overrides: Partial<DayPlan> = {}): DayPlan {
  return {
    id,
    date: "2026-11-07",
    timeZone: "Asia/Ho_Chi_Minh",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 9 * 60,
    stops,
    endTravelMode: "walk",
    city: null,
    ...overrides,
  };
}

function tripOf(days: readonly DayPlan[]): Trip {
  return {
    id: "trip-1",
    slug: SLUG,
    title: "Untitled trip",
    timeZone: "Asia/Ho_Chi_Minh",
    userId: null,
    centre: null,
    cityName: null,
    days,
    revision: 0,
  };
}

const A = stop("a");
const B = stop("b");
const C = stop("c");
const D = stop("d");
const E = stop("e");

/** Keeps every order and every mode written, and answers reads from the trip it was given. */
function repositoryFor(
  trip: Trip,
  answer: StopsArranged = { status: "changed" },
): {
  readonly repository: TripRepository;
  readonly arrangements: StopsArrangement[];
  readonly modes: LegModeUpdate[];
} {
  const arrangements: StopsArrangement[] = [];
  const modes: LegModeUpdate[] = [];
  const unstubbed = (): Promise<never> => Promise.reject(new Error(NOT_STUBBED));
  return {
    arrangements,
    modes,
    repository: {
      findBySlug: () => Promise.resolve(trip),
      findEditKeyHash: unstubbed,
      findRevision: unstubbed,
      findPlaceByProviderId: unstubbed,
      create: unstubbed,
      updateSettings: unstubbed,
      delete: unstubbed,
      addStop: unstubbed,
      setDayEndpoint: unstubbed,
      setDayStart: unstubbed,
      setDayCity: unstubbed,
      swapDays: unstubbed,
      clearDay: unstubbed,
      deleteDay: unstubbed,
      setLegMode: (update) => {
        modes.push(update);
        return Promise.resolve({ status: "set" });
      },
      updateStop: unstubbed,
      removeStop: unstubbed,
      arrangeStops: (arrangement) => {
        arrangements.push(arrangement);
        return Promise.resolve(answer);
      },
    },
  };
}

/** Every way answered, the drive the quickest, with what was asked kept. */
function driveFastest(): { readonly travelFor: TravelFor; readonly asked: TravelRequest[] } {
  const minutes = { walk: 40, drive: 12, transit: 25 } as const;
  const asked: TravelRequest[] = [];
  const estimate = (request: TravelRequest): Promise<LegResolution> => {
    asked.push(request);
    return Promise.resolve({
      status: "resolved",
      estimate: {
        mode: request.mode,
        durationMinutes: minutes[request.mode],
        distanceMeters: 3000,
        source: "google-routes",
        path: null,
        rides: null,
      },
    });
  };
  return { asked, travelFor: () => Promise.resolve({ name: "stub", estimate }) };
}

/** The modes written, by day and by the stop each leg arrives at, in an order that does not depend on timing. */
function written(modes: readonly LegModeUpdate[]): readonly string[] {
  return modes.map(({ dayId, stopId, mode }) => `${dayId} ${stopId ?? "end"} ${mode}`).sort();
}

const KEYED = { slug: SLUG, editKeyHash: HASH };

describe("arrangeStops", () => {
  const trip = tripOf([
    day("one", [A, B, C]),
    day("two", [D, E], { end: HOTEL }),
    day("three", [stop("f")]),
  ]);

  it("writes the orders it was given, and the quickest way to each leg they run differently", async () => {
    const { repository, arrangements, modes } = repositoryFor(trip);
    const orders: readonly DayOrder[] = [
      { dayId: "one", stopIds: ["a", "c"] },
      { dayId: "two", stopIds: ["d", "b", "e"] },
    ];

    const arranged = await arrangeStops({ ...KEYED, orders }, repository, driveFastest().travelFor);

    expect(arranged).toEqual({ status: "changed" });
    expect(arrangements).toEqual([{ ...KEYED, orders }]);
    // C now comes from A. On the second day B comes from D and E from B, and
    // the way to the hotel still leaves E, so whatever was chosen for it stands.
    expect(written(modes)).toEqual(["one c drive", "two b drive", "two e drive"]);
  });

  it("times a day once for where its stops end up, however many of them moved", async () => {
    const { repository, modes } = repositoryFor(trip);
    const { travelFor, asked } = driveFastest();

    // A taken to the end and then B, one after the other: C, A, B.
    await arrangeStops(
      { ...KEYED, orders: [{ dayId: "one", stopIds: ["c", "a", "b"] }] },
      repository,
      travelFor,
    );

    // B still comes from A, as it did to begin with, so only the way from C
    // to A is new, and all that was asked is the three ways of covering it.
    expect(written(modes)).toEqual(["one a drive"]);
    expect(asked).toHaveLength(3);
  });

  it("asks about nothing when the orders are the ones the days have", async () => {
    const { repository, modes } = repositoryFor(trip);
    const { travelFor, asked } = driveFastest();

    await arrangeStops(
      { ...KEYED, orders: [{ dayId: "one", stopIds: ["a", "b", "c"] }] },
      repository,
      travelFor,
    );

    expect(modes).toEqual([]);
    expect(asked).toEqual([]);
  });

  it("changes no way of travelling when the key is refused or a day would be overfilled", async () => {
    const orders: readonly DayOrder[] = [{ dayId: "one", stopIds: ["c", "b", "a"] }];
    for (const status of ["refused", "full"] as const) {
      const { repository, modes } = repositoryFor(trip, { status });
      const { travelFor, asked } = driveFastest();

      const arranged = await arrangeStops({ ...KEYED, orders }, repository, travelFor);

      expect(arranged).toEqual({ status });
      expect(modes).toEqual([]);
      expect(asked).toEqual([]);
    }
  });
});

describe("moveStop", () => {
  const trip = tripOf([day("one", [A, B, C]), day("two", [D, E], { end: HOTEL })]);

  it("takes a stop to another day, at its place there", async () => {
    const { repository, arrangements, modes } = repositoryFor(trip);

    await moveStop(
      { ...KEYED, stopId: "b", dayId: "two", toPosition: 1 },
      repository,
      driveFastest().travelFor,
    );

    expect(arrangements[0]?.orders).toEqual([
      { dayId: "one", stopIds: ["a", "c"] },
      { dayId: "two", stopIds: ["d", "b", "e"] },
    ]);
    expect(written(modes)).toEqual(["one c drive", "two b drive", "two e drive"]);
  });

  it("puts the stop last for a place past the end of the day, and relays the way out from it", async () => {
    const { repository, arrangements, modes } = repositoryFor(trip);

    await moveStop(
      { ...KEYED, stopId: "b", dayId: "two", toPosition: 9 },
      repository,
      driveFastest().travelFor,
    );

    expect(arrangements[0]?.orders[1]).toEqual({ dayId: "two", stopIds: ["d", "e", "b"] });
    expect(written(modes)).toEqual(["one c drive", "two b drive", "two end drive"]);
  });

  it("says nothing of the way to a stop that becomes a day's first with nothing before it", async () => {
    const { repository, modes } = repositoryFor(trip);

    await moveStop(
      { ...KEYED, stopId: "c", dayId: "two", toPosition: 0 },
      repository,
      driveFastest().travelFor,
    );

    // C left the end of the first day, which closes nothing over it, and
    // on the second day only D has a new way in.
    expect(written(modes)).toEqual(["two d drive"]);
  });

  it("moves the stop along its day when the day named is the one it is on", async () => {
    const { repository, arrangements, modes } = repositoryFor(trip);

    await moveStop(
      { ...KEYED, stopId: "a", dayId: "one", toPosition: 2 },
      repository,
      driveFastest().travelFor,
    );

    expect(arrangements[0]?.orders).toEqual([{ dayId: "one", stopIds: ["b", "c", "a"] }]);
    // B now opens the day with nothing before it and C still comes from B, so
    // the way into A is the one leg with new ends.
    expect(written(modes)).toEqual(["one a drive"]);
  });

  it("refuses a stop or a day that is not on the trip, and writes nothing", async () => {
    const { repository, arrangements } = repositoryFor(trip);
    const { travelFor } = driveFastest();

    const noStop = { ...KEYED, stopId: "z", dayId: "one", toPosition: 0 };
    const noDay = { ...KEYED, stopId: "a", dayId: "nine", toPosition: 0 };

    expect(await moveStop(noStop, repository, travelFor)).toEqual({ status: "refused" });
    expect(await moveStop(noDay, repository, travelFor)).toEqual({ status: "refused" });
    expect(arrangements).toEqual([]);
  });
});
