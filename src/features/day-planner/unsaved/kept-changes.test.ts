import { describe, expect, it } from "vitest";
import type { ChangeStore } from "./kept-changes";
import { keepChanges, keptChanges } from "./kept-changes";
import type { UnsavedChange } from "./shown-days";

const SLUG = "amber-quay-4k7n2q9mrv";

/** The tab's storage, as a map, with every key it was asked to hold. */
function store(): ChangeStore & { readonly held: Map<string, string> } {
  const held = new Map<string, string>();
  return {
    held,
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => {
      held.set(key, value);
    },
    removeItem: (key) => {
      held.delete(key);
    },
  };
}

/** One of every kind of change there is. */
const EVERY_KIND: readonly UnsavedChange[] = [
  {
    kind: "added",
    dayId: "d1",
    placed: false,
    stop: {
      id: "6f1d0a4e-6a51-4c7e-9a53-0c2b8f1f7d11",
      place: {
        id: "g-garden",
        providerPlaceId: "g-garden",
        name: "Botanic Garden",
        address: "North Terrace, Adelaide",
        position: { lat: -34.92, lng: 138.61 },
        openingHours: null,
      },
      stayMinutes: 60,
      travelMode: "walk",
      note: null,
    },
  },
  { kind: "arranged", orders: [{ dayId: "d1", stopIds: ["b", "a"] }] },
  { kind: "removed", stopId: "c" },
  { kind: "end-removed", dayId: "d1", which: "end" },
  { kind: "stay", stopId: "a", stayMinutes: 90 },
  { kind: "way", dayId: "d1", stopId: null, mode: "transit" },
  { kind: "leaves", dayId: "d1", startAtMinutes: 8 * 60 + 30 },
  { kind: "note", stopId: "a", note: "Bring hats" },
  {
    kind: "end-set",
    dayId: "d1",
    which: "start",
    placed: false,
    place: {
      id: "g-hotel",
      providerPlaceId: "g-hotel",
      name: "Mayfair Hotel",
      address: "King William Street, Adelaide",
      position: { lat: -34.92, lng: 138.6 },
      openingHours: null,
    },
  },
  { kind: "day-added", dayId: "0e7c4d8a-2b6f-4f1e-8d3a-5c9b7a1e2f40" },
  { kind: "named", title: "Adelaide with the kids" },
  {
    kind: "city-set",
    dayId: "d2",
    city: { providerPlaceId: "g-barossa", name: "Barossa Valley", position: { lat: -34.92, lng: 138.6 } },
    placed: false,
  },
  {
    kind: "dates",
    startDate: "2026-12-03",
    endDate: "2026-12-06",
    addedDayIds: ["7a1e2f40-0e7c-4d8a-8d3a-2b6f4f1e5c9b"],
    stopsTakenOff: [],
  },
  {
    kind: "dates",
    startDate: "2026-12-03",
    endDate: "2026-12-04",
    addedDayIds: [],
    stopsTakenOff: ["zoo", "cl9x2k4mz0001qwe8rty5uiop"],
  },
  { kind: "day-reset", dayId: "d2", stopsTakenOff: ["cl9x2k4mz0001qwe8rty5uiop"] },
  { kind: "day-deleted", dayId: "d3", stopsTakenOff: [] },
  { kind: "swapped", dayId: "d1", withDayId: "d3", from: { day: 0, withDay: 2 } },
];

describe("kept changes", () => {
  it("come back as they were kept, every kind of them, in order", () => {
    const tab = store();
    expect(keepChanges(SLUG, EVERY_KIND, tab)).toBe(true);

    expect(keptChanges(SLUG, tab)).toEqual(EVERY_KIND);
  });

  it("keep an end without the hours of the place the trip already has, which its page brings", () => {
    const tab = store();
    const open = [{ opensAt: 7 * 60, closesAt: 22 * 60 }];
    const end: UnsavedChange = {
      kind: "end-set",
      dayId: "d2",
      which: "end",
      placed: true,
      place: {
        id: "place-1",
        providerPlaceId: "g-station",
        name: "Adelaide Railway Station",
        address: null,
        position: { lat: -34.92, lng: 138.6 },
        openingHours: { 0: open, 1: open, 2: open, 3: open, 4: open, 5: open, 6: open },
      },
    };
    keepChanges(SLUG, [end], tab);

    expect(keptChanges(SLUG, tab)).toEqual([
      { ...end, place: { ...end.place, openingHours: null } },
    ]);
  });

  it("bring back dates kept before they could take a stop off as taking none", () => {
    const tab = store();
    const dates = { kind: "dates", startDate: "2026-12-03", endDate: "2026-12-04", addedDayIds: [] };
    tab.setItem(`plan2go:unsaved:${SLUG}`, JSON.stringify({ changes: [dates] }));

    expect(keptChanges(SLUG, tab)).toEqual([{ ...dates, stopsTakenOff: [] }]);
  });

  it("are kept for one trip and not another", () => {
    const tab = store();
    keepChanges(SLUG, EVERY_KIND, tab);

    expect(keptChanges("teal-pier-23456789ab", tab)).toEqual([]);
  });

  it("are let go of once there are none left to keep", () => {
    const tab = store();
    keepChanges(SLUG, EVERY_KIND, tab);
    keepChanges(SLUG, [], tab);

    expect(tab.held.size).toBe(0);
    expect(keptChanges(SLUG, tab)).toEqual([]);
  });

  it("are let go of, and none come back, when what is kept cannot be read", () => {
    const tab = store();
    tab.setItem(`plan2go:unsaved:${SLUG}`, "{ not json");
    expect(keptChanges(SLUG, tab)).toEqual([]);
    expect(tab.held.size).toBe(0);

    tab.setItem(
      `plan2go:unsaved:${SLUG}`,
      JSON.stringify({ changes: [{ kind: "stay", stopId: "a", stayMinutes: -5 }] }),
    );
    expect(keptChanges(SLUG, tab)).toEqual([]);
    expect(tab.held.size).toBe(0);

    tab.setItem(`plan2go:unsaved:${SLUG}`, JSON.stringify({ changes: [{ kind: "flight" }] }));
    expect(keptChanges(SLUG, tab)).toEqual([]);
  });

  it("are not kept where the tab will not keep anything, and say so", () => {
    const full: ChangeStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error("The quota has been exceeded.");
      },
      removeItem: () => undefined,
    };

    expect(keepChanges(SLUG, EVERY_KIND, full)).toBe(false);
  });

  it("are the oldest ones, when there are more than anyone makes", () => {
    const tab = store();
    const many: readonly UnsavedChange[] = Array.from({ length: 600 }, (_unused, at) => ({
      kind: "stay",
      stopId: "a",
      stayMinutes: at,
    }));
    keepChanges(SLUG, many, tab);

    const back = keptChanges(SLUG, tab);
    expect(back).toHaveLength(500);
    expect(back[0]).toEqual({ kind: "stay", stopId: "a", stayMinutes: 0 });
  });
});
