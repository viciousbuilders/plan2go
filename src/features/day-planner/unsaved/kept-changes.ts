import { z } from "zod";
import { MAX_STOPS_PER_DAY } from "@/core/model/day";
import { TRAVEL_MODES } from "@/core/model/leg";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import type { UnsavedChange } from "./shown-days";

/**
 * Where changes are kept: the tab's own storage, which a reload keeps and
 * closing the tab empties, or whatever stands in for it in a test.
 */
export type ChangeStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * More than anyone makes while the connection is down. A line longer than
 * this was not made by somebody planning, and is not kept.
 */
const MOST_KEPT = 500;

const latLng = z.object({ lat: z.number(), lng: z.number() });
const id = z.string().min(1).max(300);
const mode = z.enum(TRAVEL_MODES);
const end = z.enum(["start", "end"]);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * A place being put on the trip, kept without its opening hours, which a place
 * chosen from a search does not have yet, and which the page that comes once
 * it is saved brings.
 */
const keptPlace = z.object({
  id,
  providerPlaceId: id.nullable(),
  name: z.string().max(500),
  address: z.string().max(1000).nullable(),
  position: latLng,
  openingHours: z.null(),
});

/**
 * A change as it is kept. Every kind there is, said as what it comes to, so a
 * change sent twice, once before the tab was reloaded and once after, comes to
 * the same thing.
 */
const keptChange = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("added"),
    dayId: id,
    placed: z.boolean(),
    stop: z.object({
      id,
      place: keptPlace,
      stayMinutes: z.number().int().min(0),
      travelMode: mode,
      note: z.string().nullable(),
    }),
  }),
  z.object({
    kind: z.literal("arranged"),
    orders: z.array(z.object({ dayId: id, stopIds: z.array(id).readonly() })).readonly(),
  }),
  z.object({ kind: z.literal("removed"), stopId: id }),
  z.object({ kind: z.literal("end-removed"), dayId: id, which: end }),
  z.object({
    kind: z.literal("end-set"),
    dayId: id,
    which: end,
    place: keptPlace,
    placed: z.boolean(),
  }),
  z.object({ kind: z.literal("stay"), stopId: id, stayMinutes: z.number().int().min(0) }),
  z.object({ kind: z.literal("way"), dayId: id, stopId: id.nullable(), mode }),
  z.object({ kind: z.literal("leaves"), dayId: id, startAtMinutes: z.number().int().min(0) }),
  z.object({ kind: z.literal("note"), stopId: id, note: z.string().nullable() }),
  z.object({ kind: z.literal("day-added"), dayId: id }),
  z.object({ kind: z.literal("named"), title: z.string().max(500) }),
  z.object({
    kind: z.literal("city-set"),
    dayId: id,
    city: z.object({ providerPlaceId: id, name: z.string().max(500), position: latLng }),
    placed: z.boolean(),
  }),
  z.object({
    kind: z.literal("dates"),
    startDate: isoDate,
    endDate: isoDate,
    addedDayIds: z.array(id).max(MAX_TRIP_DAYS).readonly(),
    // None for dates kept before they could take a planned day off, which
    // were only ever sent when they took no stop off.
    stopsTakenOff: z
      .array(id)
      .max(MAX_TRIP_DAYS * MAX_STOPS_PER_DAY)
      .readonly()
      .default([]),
  }),
  z.object({
    kind: z.literal("day-reset"),
    dayId: id,
    stopsTakenOff: z.array(id).max(200).readonly(),
  }),
  z.object({
    kind: z.literal("day-deleted"),
    dayId: id,
    stopsTakenOff: z.array(id).max(200).readonly(),
  }),
  z.object({
    kind: z.literal("swapped"),
    dayId: id,
    withDayId: id,
    from: z.object({
      day: z.number().int().min(0).max(MAX_TRIP_DAYS - 1),
      withDay: z.number().int().min(0).max(MAX_TRIP_DAYS - 1),
    }),
  }),
]);

const kept = z.object({ changes: z.array(keptChange).max(MOST_KEPT) });

type KeptChange = z.input<typeof keptChange>;

/** Where a trip's changes are kept, so two trips open in one tab, one after the other, keep their own. */
function keyFor(slug: string): string {
  return `plan2go:unsaved:${slug}`;
}

/**
 * A change in the shape it is kept in. Typed against the schema, so a kind of
 * change added to the planner and not to what is kept fails to compile here
 * rather than being lost from the tab without a word.
 */
function asKept(change: UnsavedChange): KeptChange {
  switch (change.kind) {
    case "added":
      return {
        ...change,
        stop: { ...change.stop, place: { ...change.stop.place, openingHours: null } },
      };
    case "end-set":
      return { ...change, place: { ...change.place, openingHours: null } };
    default:
      return change;
  }
}

/**
 * The changes kept for a trip, oldest first: shown on the trip in this tab
 * and not answered before it was reloaded or put away. None for anything kept
 * that cannot be read, which is let go of rather than half sent.
 */
export function keptChanges(slug: string, store: ChangeStore): readonly UnsavedChange[] {
  const text = store.getItem(keyFor(slug));
  if (text === null) {
    return [];
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    store.removeItem(keyFor(slug));
    return [];
  }
  const parsed = kept.safeParse(value);
  if (!parsed.success) {
    store.removeItem(keyFor(slug));
    return [];
  }
  return parsed.data.changes;
}

/**
 * Keeps the changes not yet answered on a trip, in place of any kept before,
 * or lets go of them all when there are none. Answers whether they are kept:
 * a tab whose storage is full or switched off keeps nothing, and they are
 * still sent for as long as the tab is open.
 */
export function keepChanges(
  slug: string,
  changes: readonly UnsavedChange[],
  store: ChangeStore,
): boolean {
  try {
    if (changes.length === 0) {
      store.removeItem(keyFor(slug));
    } else {
      // The oldest, since each later change was made on top of them.
      const kept = changes.slice(0, MOST_KEPT).map(asKept);
      store.setItem(keyFor(slug), JSON.stringify({ changes: kept }));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * The tab's own storage, or null where the browser will not give it, as some
 * do with storage switched off. Asked for in the browser only.
 */
export function tabStore(): ChangeStore | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}
