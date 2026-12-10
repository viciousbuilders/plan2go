import { describe, expect, it } from "vitest";
import type { DayEndpoint, DayPlan } from "@/core/model/day";
import type { LegResolution, TravelMode } from "@/core/model/leg";
import { TRAVEL_MODES } from "@/core/model/leg";
import type { Place, WeeklyOpeningHours } from "@/core/model/place";
import type { Stop } from "@/core/model/stop";
import { computeDay } from "@/core/time/compute-day";
import { legTargets } from "@/core/time/day-points";
import { formatClock } from "@/core/time/minutes";
import type { PlannedDay } from "../compute-trip";
import type { ShownDay, UnsavedChange } from "./shown-days";
import { addedStop, placedStops, samePlaces, shownDays } from "./shown-days";

const TAKES: Readonly<Record<TravelMode, number>> = { drive: 10, transit: 25, walk: 20 };

function place(id: string, openingHours: WeeklyOpeningHours | null = null): Place {
  return {
    id: `place-${id}`,
    providerPlaceId: `g-${id}`,
    name: id,
    address: null,
    position: { lat: -33.86, lng: 151.21 },
    openingHours,
  };
}

/** An hour at each, reached on foot unless said otherwise. */
function stop(id: string, over: Partial<Stop> = {}): Stop {
  return { id, place: place(id), stayMinutes: 60, travelMode: "walk", note: null, ...over };
}

const HOTEL: DayEndpoint = { place: place("hotel") };

function plan(id: string, stops: readonly Stop[], over: Partial<DayPlan> = {}): DayPlan {
  return {
    id,
    date: "2026-12-01",
    timeZone: "Australia/Sydney",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 9 * 60,
    stops,
    endTravelMode: "walk",
    city: null,
    ...over,
  };
}

/** A day as the server draws it: each leg twenty minutes' walk, ten driven, twenty five by public transport. */
function drawn(day: DayPlan, unanswered: readonly number[] = []): PlannedDay {
  const modes = [...day.stops.map((one) => one.travelMode), day.endTravelMode];
  const targets = legTargets(day);
  const first = day.start === null ? 1 : 0;
  const legs = targets.map((target, index) => {
    const chosen = modes[index + first] ?? "walk";
    const answered = !unanswered.includes(index);
    return {
      target,
      chosen,
      options: TRAVEL_MODES.map((mode) => ({
        mode,
        durationMinutes: answered ? TAKES[mode] : null,
        distanceMeters: answered ? 1500 : null,
        rough: false,
        path: null,
        rides: null,
      })),
      directions: null,
    };
  });
  const answers = legs.map(({ chosen }, index): LegResolution =>
    unanswered.includes(index)
      ? { status: "unresolved", reason: "no-route" }
      : {
          status: "resolved",
          estimate: {
            mode: chosen,
            durationMinutes: TAKES[chosen],
            distanceMeters: 1500,
            source: "google-routes",
            path: null,
            rides: null,
          },
        },
  );
  return { plan: day, computed: computeDay({ day, legs: answers }), legs };
}

/**
 * A day read down the page, each stop as its name and when it is reached, with
 * a question mark after a time that is still being worked out and nothing but
 * the mark where there is none to show; a leg being worked out is three dots.
 */
function read(day: ShownDay | undefined): readonly string[] {
  if (day === undefined) {
    return [];
  }
  const clock = (minutes: number | undefined): string =>
    minutes === undefined ? "" : formatClock(minutes);
  const offset = day.plan.start === null ? -1 : 0;
  const lines = day.computed.stops.flatMap((one, at) => [
    ...(day.waiting?.legs.has(at + offset) === true ? ["..."] : []),
    `${one.stopId} ${clock(one.arrival?.minutesFromMidnight)}${
      day.waiting?.stops.has(one.stopId) === true ? "?" : ""
    }`,
  ]);
  if (day.plan.end === null) {
    return lines;
  }
  return [
    ...lines,
    ...(day.waiting?.legs.has(day.legs.length - 1) === true ? ["..."] : []),
    `end ${clock(day.computed.ends?.minutesFromMidnight)}${day.waiting?.end === true ? "?" : ""}`,
  ];
}

const A = stop("a");
const B = stop("b");
const C = stop("c");
const D = stop("d");

const ZOO = { providerPlaceId: "g-zoo", name: "Zoo", address: "Mosman", position: null };
const FERRY = {
  providerPlaceId: "g-ferry",
  name: "Ferry",
  address: null,
  position: { lat: -33.85, lng: 151.22 },
};

function order(dayId: string, stopIds: string): UnsavedChange {
  return { kind: "arranged", orders: [{ dayId, stopIds: [...stopIds] }] };
}

describe("shownDays", () => {
  it("is the server's own days while nothing is being saved", () => {
    const days = [drawn(plan("one", [A, B])), drawn(plan("two", []))];
    expect(shownDays(days, [])).toBe(days);
  });

  it("is the server's own days again once they carry the change", () => {
    const added = addedStop("zoo", plan("one", [A]), ZOO);
    const days = [drawn(plan("one", [B, A, stop("zoo")])), drawn(plan("two", []))];
    expect(shownDays(days, [order("one", "ba"), added])).toBe(days);
  });

  it("draws only the day that changed again", () => {
    const days = [drawn(plan("one", [A, B])), drawn(plan("two", [C]))];
    const shown = shownDays(days, [order("one", "ba")]);
    expect(shown[0]).not.toBe(days[0]);
    expect(shown[1]).toBe(days[1]);
  });
});

describe("a place just added", () => {
  it("has its times at once on an empty day, where nothing travels to it", () => {
    const empty = drawn(plan("one", []));
    const [day] = shownDays([empty], [addedStop("zoo", empty.plan, ZOO)]);

    expect(read(day)).toEqual(["zoo 09:00"]);
    expect(day?.plan.stops[0]).toMatchObject({
      id: "zoo",
      stayMinutes: 60,
      place: { name: "Zoo", address: "Mosman", openingHours: null },
    });
  });

  it("waits for the way to it, and leaves the times before it as they are", () => {
    const was = drawn(plan("one", [A, B]));
    const [day] = shownDays([was], [addedStop("zoo", was.plan, ZOO)]);

    expect(read(day)).toEqual(["a 09:00", "b 10:20", "...", "zoo ?"]);
    expect(day?.computed.conflicts).toEqual([]);
  });

  it("makes the way to where the day ends wait too, which keeps the time it had", () => {
    const was = drawn(plan("one", [A], { start: HOTEL, end: HOTEL }));
    const [day] = shownDays([was], [addedStop("zoo", was.plan, ZOO)]);

    expect(read(was)).toEqual(["a 09:20", "end 10:40"]);
    expect(read(day)).toEqual(["a 09:20", "...", "zoo ?", "...", "end 10:40?"]);
  });

  it("has no place on the map until it is looked up, unless it was found with one", () => {
    const was = drawn(plan("one", [A]));
    const zoo = addedStop("zoo", was.plan, ZOO);
    const ferry = addedStop("ferry", was.plan, FERRY);

    const [day] = shownDays([was], [zoo, ferry]);
    expect([...(day?.waiting?.unplaced ?? [])]).toEqual(["zoo"]);
    expect(day?.plan.stops[2]?.place.position).toEqual(FERRY.position);

    // The page with the first of them on it arrives: that one is placed.
    const since = drawn(plan("one", [A, stop("zoo")]));
    const [later] = shownDays([since], [zoo, ferry]);
    expect([...(later?.waiting?.unplaced ?? [])]).toEqual([]);
    expect(read(later)).toEqual(["a 09:00", "zoo 10:20", "...", "ferry ?"]);
  });

  it("can be moved before it is saved", () => {
    const was = drawn(plan("one", [A, B]));
    const [day] = shownDays(
      [was],
      [
        addedStop("z", was.plan, ZOO),
        { kind: "arranged", orders: [{ dayId: "one", stopIds: ["z", "a", "b"] }] },
      ],
    );
    expect(read(day)).toEqual(["z 09:00", "...", "a 09:00?", "b 10:20?"]);
  });

  it("goes with whatever was done to it when it is refused", () => {
    const was = drawn(plan("one", [A, B]));
    expect(shownDays([was], [order("one", "zab")])[0]).toBe(was);
  });
});

describe("a day put in another order", () => {
  it("keeps every time before the first new leg, and the last times known after it", () => {
    const was = drawn(plan("one", [A, B, C, D]));
    const [day] = shownDays([was], [order("one", "abdc")]);

    expect(read(was)).toEqual(["a 09:00", "b 10:20", "c 11:40", "d 13:00"]);
    expect(read(day)).toEqual(["a 09:00", "b 10:20", "...", "d 13:00?", "...", "c 11:40?"]);
  });

  it("times the first stop at once on a day that starts at it", () => {
    const was = drawn(plan("one", [A, B, C]));
    const [day] = shownDays([was], [order("one", "cab")]);

    // B still comes from A, so the way between them is known, though not when.
    expect(read(day)).toEqual(["c 09:00", "...", "a 09:00?", "b 10:20?"]);
    expect(day?.legs[1]).toBe(was.legs[0]);
    expect(day?.computed.legs[1]?.durationMinutes).toBe(20);
  });

  it("waits for nothing when it is put in the order it has", () => {
    const was = drawn(plan("one", [A, B, C]));
    expect(shownDays([was], [order("one", "abc")])[0]).toBe(was);
  });

  it("waits again for a leg one change broke and the next put back", () => {
    const was = drawn(plan("one", [A, B, C, D]));
    const away = order("one", "cabd");
    const back = order("one", "bcad");
    const [day] = shownDays([was], [away, back]);

    // C came from B to begin with. The first change took it off B, and the
    // server works the way between them out again for the second.
    expect(read(day)).toEqual(["b 09:00", "...", "c 11:40?", "...", "a 09:00?", "...", "d 13:00?"]);

    // The first one's page arrives with the way from C to A on it, and nothing
    // that was certain before it did is in doubt after.
    const [later] = shownDays([drawn(plan("one", [C, A, B, D]))], [back]);
    expect(read(later)).toEqual(["b 09:00", "...", "c 09:00?", "a 10:20?", "...", "d 13:00?"]);
  });

  it("takes a stop to another day, which closes over the one and joins the other last", () => {
    const days = [drawn(plan("one", [A, B, C])), drawn(plan("two", [D]))];
    const [one, two] = shownDays(days, [
      {
        kind: "arranged",
        orders: [
          { dayId: "one", stopIds: ["a", "c"] },
          { dayId: "two", stopIds: ["d", "b"] },
        ],
      },
    ]);

    expect(read(one)).toEqual(["a 09:00", "...", "c 11:40?"]);
    // When it was reached on the day it left says nothing about this one.
    expect(read(two)).toEqual(["d 09:00", "...", "b ?"]);
  });

  it("times a day at once when the stop that left it opened it", () => {
    const days = [drawn(plan("one", [A, B, C])), drawn(plan("two", []))];
    const [one] = shownDays(days, [
      {
        kind: "arranged",
        orders: [
          { dayId: "one", stopIds: ["b", "c"] },
          { dayId: "two", stopIds: ["a"] },
        ],
      },
    ]);

    // The walk from B to C takes as long as it did, whenever it is made.
    expect(read(one)).toEqual(["b 09:00", "c 10:20"]);
  });

  it("waits on public transport that is now set out on at another time", () => {
    const byTrain = stop("c", { travelMode: "transit" });
    const days = [drawn(plan("one", [A, B, byTrain, D])), drawn(plan("two", []))];
    const [one] = shownDays(days, [
      {
        kind: "arranged",
        orders: [
          { dayId: "one", stopIds: ["b", "c", "d"] },
          { dayId: "two", stopIds: ["a"] },
        ],
      },
    ]);

    // Timed for now by what it took before, and said to be waiting.
    expect(read(one)).toEqual(["b 09:00", "c 10:25?", "d 11:45?"]);
    expect(one?.waiting?.legs.size).toBe(0);
  });

  it("goes on saying a leg nobody could answer has no answer", () => {
    const was = drawn(plan("one", [A, B, C, D]), [0]);
    const [day] = shownDays([was], [order("one", "abdc")]);

    expect(read(was)).toEqual(["a 09:00", "b ", "c ", "d "]);
    expect(read(day)).toEqual(["a 09:00", "b ", "...", "d ?", "...", "c ?"]);
    expect(day?.computed.conflicts).toEqual(was.computed.conflicts.slice(0, 1));
  });

  it("finds the conflicts it can, and keeps the last ones known where it cannot", () => {
    const until = (closesAt: number): WeeklyOpeningHours => {
      const open = [{ opensAt: 9 * 60 + 30, closesAt }];
      return { 0: open, 1: open, 2: open, 3: open, 4: open, 5: open, 6: open };
    };
    const market = stop("m", { place: place("m", until(13 * 60)) });
    const was = drawn(plan("one", [A, B, C, market]));
    const kinds = (day: ShownDay | undefined): readonly string[] =>
      (day?.computed.conflicts ?? []).map((conflict) => conflict.kind);

    // Reached at 13:00, as it closes.
    expect(kinds(was)).toEqual(["arrives-after-close"]);
    // First, it is reached at 09:00 for certain, and that is before it opens.
    expect(kinds(shownDays([was], [order("one", "mabc")])[0])).toEqual(["arrives-before-open"]);
    // Third, nobody knows when yet, so what was last known stands.
    expect(kinds(shownDays([was], [order("one", "abmc")])[0])).toEqual(["arrives-after-close"]);
  });
});

describe("samePlaces", () => {
  const was = drawn(plan("one", [A, B, C], { end: HOTEL }));
  const after = (change: UnsavedChange): ShownDay => shownDays([was], [change])[0] ?? was;

  it("holds for a day put in another order, and for a place with nowhere to be yet", () => {
    expect(samePlaces(was, after(order("one", "cab")))).toBe(true);
    const adding = after(addedStop("zoo", was.plan, ZOO));
    expect(samePlaces(was, adding)).toBe(true);
    expect(placedStops(adding)).toEqual([A, B, C]);
  });

  it("does not for a place that has come, or one that has gone", () => {
    expect(samePlaces(was, after(addedStop("ferry", was.plan, FERRY)))).toBe(false);
    expect(samePlaces(was, drawn(plan("one", [A, B], { end: HOTEL })))).toBe(false);
    expect(samePlaces(was, drawn(plan("one", [A, B, C])))).toBe(false);
  });
});
