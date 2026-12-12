import { describe, expect, it } from "vitest";
import type { DayPlan } from "@/core/model/day";
import type { Trip } from "@/core/model/trip";
import { hashEditKey } from "../ownership/edit-key";
import type { TripRepository, TripSettingsUpdate } from "../repositories/trip-repository";
import { renameTrip } from "./rename-trip";

const NOT_STUBBED = "This stub only answers renaming a trip.";
const SLUG = "amber-quay-4k7n2q9mrv";
const HASH = hashEditKey("the-key-out-of-the-edit-link-0123456789");

function day(id: string, date: string): DayPlan {
  return {
    id,
    date,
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

/** Holds a trip of three days from 3 December, and keeps every settings write asked for. */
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

const THREE_DAYS = [day("d1", "2026-12-03"), day("d2", "2026-12-04"), day("d3", "2026-12-05")];

describe("renameTrip", () => {
  it("writes the name, and the dates and days the trip has now", async () => {
    const { repository, writes } = repositoryFor(THREE_DAYS);

    const result = await renameTrip(
      { slug: SLUG, editKeyHash: HASH, title: "Adelaide with the kids" },
      repository,
    );

    expect(result).toEqual({ status: "renamed" });
    expect(writes).toEqual([
      {
        slug: SLUG,
        editKeyHash: HASH,
        title: "Adelaide with the kids",
        startDate: "2026-12-03",
        dayCount: 3,
        startAtMinutes: 9 * 60,
      },
    ]);
  });

  it("comes to the same name when it is sent twice", async () => {
    const { repository, writes } = repositoryFor(THREE_DAYS);
    const request = { slug: SLUG, editKeyHash: HASH, title: "Adelaide with the kids" };

    await renameTrip(request, repository);
    await renameTrip(request, repository);

    expect(writes.map((write) => [write.title, write.startDate, write.dayCount])).toEqual([
      ["Adelaide with the kids", "2026-12-03", 3],
      ["Adelaide with the kids", "2026-12-03", 3],
    ]);
  });

  it("turns away a key that is not the trip's, and a trip that is not there", async () => {
    const { repository, writes } = repositoryFor(THREE_DAYS);
    const other = hashEditKey("somebody-elses-key-0123456789abcdefgh");

    expect(
      await renameTrip({ slug: SLUG, editKeyHash: other, title: "Mine now" }, repository),
    ).toEqual({ status: "refused" });
    expect(
      await renameTrip(
        { slug: "nobody-here-0000000000", editKeyHash: HASH, title: "Mine now" },
        repository,
      ),
    ).toEqual({ status: "refused" });
    expect(writes).toEqual([]);
  });
});
