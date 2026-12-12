import { describe, expect, it } from "vitest";
import type { DayPlan } from "@/core/model/day";
import type { Stop } from "@/core/model/stop";
import type { Trip } from "@/core/model/trip";
import { hashEditKey } from "../ownership/edit-key";
import type { TripRepository, TripSettingsUpdate } from "../repositories/trip-repository";
import { setTripDates } from "./set-trip-dates";

const NOT_STUBBED = "This stub only answers changing the trip's dates.";
const SLUG = "amber-quay-4k7n2q9mrv";
const HASH = hashEditKey("the-key-out-of-the-edit-link-0123456789");
const ADDED = ["0e7c4d8a-2b6f-4f1e-8d3a-5c9b7a1e2f40", "7a1e2f40-0e7c-4d8a-8d3a-2b6f4f1e5c9b"];

const ZOO: Stop = {
  id: "zoo",
  place: {
    id: "place-zoo",
    providerPlaceId: "g-zoo",
    name: "Adelaide Zoo",
    address: null,
    position: { lat: -34.91, lng: 138.61 },
    openingHours: null,
  },
  stayMinutes: 120,
  travelMode: "walk",
  note: null,
};

function day(id: string, date: string, stops: readonly Stop[] = []): DayPlan {
  return {
    id,
    date,
    timeZone: "Australia/Adelaide",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 9 * 60,
    stops,
    endTravelMode: "walk",
    city: null,
  };
}

/** Holds a trip called Adelaide, and keeps every settings write asked for. */
function repositoryFor(days: readonly DayPlan[]): {
  readonly repository: TripRepository;
  readonly writes: TripSettingsUpdate[];
} {
  const writes: TripSettingsUpdate[] = [];
  const unstubbed = (): Promise<never> => Promise.reject(new Error(NOT_STUBBED));
  const trip: Trip = {
    id: "trip-1",
    slug: SLUG,
    title: "Adelaide",
    timeZone: "Australia/Adelaide",
    userId: null,
    centre: null,
    cityName: null,
    days,
    revision: 4,
  };
  return {
    writes,
    repository: {
      findBySlug: (slug) => Promise.resolve(slug === SLUG ? trip : null),
      findEditKeyHash: () => Promise.resolve(HASH),
      findRevision: unstubbed,
      create: unstubbed,
      updateSettings: (update) => {
        if (update.editKeyHash !== HASH) {
          return Promise.resolve({ status: "refused" });
        }
        writes.push(update);
        return Promise.resolve({ status: "updated" });
      },
      delete: unstubbed,
      findPlaceByProviderId: unstubbed,
      addStop: unstubbed,
      setDayEndpoint: unstubbed,
      setDayStart: unstubbed,
      setDayCity: unstubbed,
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

const THREE_DAYS = [
  day("d1", "2026-12-03", [ZOO]),
  day("d2", "2026-12-04"),
  day("d3", "2026-12-05"),
];

describe("setTripDates", () => {
  it("writes the dates, the days they come to and the planner's names for new ones, and keeps the name", async () => {
    const { repository, writes } = repositoryFor(THREE_DAYS);

    const result = await setTripDates(
      {
        slug: SLUG,
        editKeyHash: HASH,
        startDate: "2026-12-10",
        endDate: "2026-12-14",
        addedDayIds: ADDED,
        stopsTakenOff: [],
      },
      repository,
    );

    expect(result).toEqual({ status: "set" });
    expect(writes).toEqual([
      {
        slug: SLUG,
        editKeyHash: HASH,
        title: "Adelaide",
        startDate: "2026-12-10",
        dayCount: 5,
        startAtMinutes: 9 * 60,
        addedDayIds: ADDED,
      },
    ]);
  });

  const oneDay = {
    slug: SLUG,
    editKeyHash: HASH,
    startDate: "2026-12-03",
    endDate: "2026-12-03",
    addedDayIds: [],
  };

  it("takes empty days off the end", async () => {
    const { repository, writes } = repositoryFor(THREE_DAYS);

    const result = await setTripDates({ ...oneDay, stopsTakenOff: [] }, repository);

    expect(result).toEqual({ status: "set" });
    expect(writes.map((write) => write.dayCount)).toEqual([1]);
  });

  it("takes planned days off the end with the stops it was said to take", async () => {
    const { repository, writes } = repositoryFor([
      day("d1", "2026-12-03"),
      day("d2", "2026-12-04", [ZOO]),
      day("d3", "2026-12-05", [{ ...ZOO, id: "zoo-again" }]),
    ]);

    const result = await setTripDates({ ...oneDay, stopsTakenOff: ["zoo", "zoo-again"] }, repository);

    expect(result).toEqual({ status: "set" });
    expect(writes.map((write) => write.dayCount)).toEqual([1]);
  });

  it("turns away dates that would take off a stop it was not said to take, and writes nothing", async () => {
    const { repository, writes } = repositoryFor([
      day("d1", "2026-12-03"),
      day("d2", "2026-12-04", [ZOO, { ...ZOO, id: "put-there-since" }]),
    ]);

    expect(await setTripDates({ ...oneDay, stopsTakenOff: [] }, repository)).toEqual({
      status: "planned",
    });
    expect(await setTripDates({ ...oneDay, stopsTakenOff: ["zoo"] }, repository)).toEqual({
      status: "planned",
    });
    expect(writes).toEqual([]);
  });

  it("turns away a key that is not the trip's, and a trip that is not there", async () => {
    const { repository, writes } = repositoryFor(THREE_DAYS);
    const other = hashEditKey("somebody-elses-key-0123456789abcdefgh");
    const dates = { startDate: "2026-12-10", endDate: "2026-12-12", addedDayIds: [], stopsTakenOff: [] };

    expect(await setTripDates({ slug: SLUG, editKeyHash: other, ...dates }, repository)).toEqual({
      status: "refused",
    });
    expect(
      await setTripDates({ slug: "nobody-here-0000000000", editKeyHash: HASH, ...dates }, repository),
    ).toEqual({ status: "refused" });
    expect(writes).toEqual([]);
  });
});
