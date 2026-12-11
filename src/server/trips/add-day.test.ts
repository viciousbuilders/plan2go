import { describe, expect, it } from "vitest";
import type { DayPlan } from "@/core/model/day";
import type { Trip } from "@/core/model/trip";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import { hashEditKey } from "../ownership/edit-key";
import type { TripRepository, TripSettingsUpdate } from "../repositories/trip-repository";
import { addDay } from "./add-day";

const NOT_STUBBED = "This stub only answers adding a day.";
const SLUG = "amber-quay-4k7n2q9mrv";
const HASH = hashEditKey("the-key-out-of-the-edit-link-0123456789");
const NAMED = "0e7c4d8a-2b6f-4f1e-8d3a-5c9b7a1e2f40";

function day(id: string): DayPlan {
  return {
    id,
    date: "2026-12-01",
    timeZone: "Australia/Adelaide",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 9 * 60,
    stops: [],
    endTravelMode: "walk",
    city: null,
  };
}

function tripOf(days: readonly DayPlan[]): Trip {
  return {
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
}

/** Holds the trip and its key, and keeps every settings write asked for. */
function repositoryFor(trip: Trip): {
  readonly repository: TripRepository;
  readonly writes: TripSettingsUpdate[];
} {
  const writes: TripSettingsUpdate[] = [];
  const unstubbed = (): Promise<never> => Promise.reject(new Error(NOT_STUBBED));
  return {
    writes,
    repository: {
      findBySlug: () => Promise.resolve(trip),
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

describe("addDay", () => {
  it("puts a day on the end under the name the planner gave it", async () => {
    const { repository, writes } = repositoryFor(tripOf([day("d1"), day("d2")]));

    const result = await addDay({ slug: SLUG, editKeyHash: HASH, dayId: NAMED }, repository);

    expect(result).toEqual({ status: "added" });
    expect(writes).toMatchObject([{ dayCount: 3, addedDayIds: [NAMED] }]);
  });

  it("leaves the name to storage when the planner gave none", async () => {
    const { repository, writes } = repositoryFor(tripOf([day("d1")]));

    await addDay({ slug: SLUG, editKeyHash: HASH }, repository);

    expect(writes).toHaveLength(1);
    expect(writes[0]?.addedDayIds).toBeUndefined();
  });

  it("answers a day asked for again as added, and adds no second one", async () => {
    const { repository, writes } = repositoryFor(tripOf([day("d1"), day(NAMED)]));

    const result = await addDay({ slug: SLUG, editKeyHash: HASH, dayId: NAMED }, repository);

    expect(result).toEqual({ status: "added" });
    expect(writes).toEqual([]);
  });

  it("turns away a key that is not the trip's, whether or not the day is there", async () => {
    const { repository, writes } = repositoryFor(tripOf([day("d1"), day(NAMED)]));
    const other = hashEditKey("somebody-elses-key-0123456789abcdefgh");

    expect(await addDay({ slug: SLUG, editKeyHash: other, dayId: NAMED }, repository)).toEqual({
      status: "refused",
    });
    expect(await addDay({ slug: SLUG, editKeyHash: other }, repository)).toEqual({
      status: "refused",
    });
    expect(writes).toEqual([]);
  });

  it("adds nothing past the longest a trip runs to", async () => {
    const full = Array.from({ length: MAX_TRIP_DAYS }, (_, at) => day(`d${String(at)}`));
    const { repository, writes } = repositoryFor(tripOf(full));

    expect(await addDay({ slug: SLUG, editKeyHash: HASH, dayId: NAMED }, repository)).toEqual({
      status: "too-long",
    });
    expect(writes).toEqual([]);
  });
});
