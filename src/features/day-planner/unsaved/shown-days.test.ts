import { describe, expect, it } from "vitest";
import { cityKey } from "@/core/model/city-colors";
import type { DayCity, DayEndpoint, DayPlan } from "@/core/model/day";
import { sameCity } from "@/core/model/day-city";
import type { LegResolution, TravelMode } from "@/core/model/leg";
import { TRAVEL_MODES } from "@/core/model/leg";
import type { Place, WeeklyOpeningHours } from "@/core/model/place";
import type { Stop } from "@/core/model/stop";
import { ordersAfterMove, withStopOrders } from "@/core/model/stop-order";
import type { Trip } from "@/core/model/trip";
import type { PlacesProvider } from "@/core/ports/places-provider";
import type { TravelProvider } from "@/core/ports/travel-provider";
import { computeDay } from "@/core/time/compute-day";
import { legTargets } from "@/core/time/day-points";
import { formatClock } from "@/core/time/minutes";
import { addDays } from "@/core/time/zoned";
import type { TripRepository } from "@/server/repositories/trip-repository";
import { addDay } from "@/server/trips/add-day";
import { clearDay } from "@/server/trips/clear-day";
import { deleteDay } from "@/server/trips/delete-day";
import { addStopFromSearch } from "@/server/trips/add-stop";
import { arrangeStops, removeStop, setStopNote, setStopStay } from "@/server/trips/edit-stop";
import { setDayCity } from "@/server/trips/set-day-city";
import { setDayEndpoint } from "@/server/trips/set-day-endpoint";
import { setDayStart } from "@/server/trips/set-day-start";
import { renameTrip } from "@/server/trips/rename-trip";
import { setLegMode } from "@/server/trips/set-leg-mode";
import { setTripDates } from "@/server/trips/set-trip-dates";
import { swapDays } from "@/server/trips/swap-days";
import type { PlannedDay } from "../compute-trip";
import { computeTrip } from "../compute-trip";
import { directionsUrl } from "../directions-url";
import type { ShownDay, UnsavedChange } from "./shown-days";
import {
  addedStop,
  movedToCity,
  newDates,
  placedEnd,
  placedStops,
  sameOnTheMap,
  samePlaces,
  setEnd,
  shownDays,
  shownTitle,
} from "./shown-days";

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

describe("a stop taken off its day", () => {
  it("leaves the leg that closes over it to be worked out, and the times past that as they were", () => {
    const was = drawn(plan("one", [A, B, C, D]));
    const [day] = shownDays([was], [{ kind: "removed", stopId: "b" }]);
    expect(read(day)).toEqual(["a 09:00", "...", "c 11:40?", "d 13:00?"]);
  });

  it("times the rest at once when the day set out from it, and when nothing came after it", () => {
    const was = drawn(plan("one", [A, B, C]));
    const without = (stopId: string): readonly string[] =>
      read(shownDays([was], [{ kind: "removed", stopId }])[0]);
    expect(without("a")).toEqual(["b 09:00", "c 10:20"]);
    expect(without("c")).toEqual(["a 09:00", "b 10:20"]);
  });

  it("makes the way to where the day ends wait when it was the last", () => {
    const was = drawn(plan("one", [A, B], { end: HOTEL }));
    const [day] = shownDays([was], [{ kind: "removed", stopId: "b" }]);
    expect(read(day)).toEqual(["a 09:00", "...", "end 11:40?"]);
  });

  it("is off the day before it was ever saved", () => {
    const was = drawn(plan("one", [A]));
    const changes = [addedStop("zoo", was.plan, ZOO), { kind: "removed", stopId: "zoo" }] as const;
    expect(read(shownDays([was], changes)[0])).toEqual(["a 09:00"]);
    expect(shownDays([drawn(plan("one", []))], changes)[0]?.plan.stops).toEqual([]);
  });

  it("is the server's own day once it has gone", () => {
    const days = [drawn(plan("one", [A, C]))];
    expect(shownDays(days, [{ kind: "removed", stopId: "b" }])).toBe(days);
  });
});

describe("an end taken off its day", () => {
  const was = drawn(plan("one", [A, B], { start: HOTEL, end: HOTEL }));

  it("has the day set out from its first stop, with every time known at once", () => {
    const [day] = shownDays([was], [{ kind: "end-removed", dayId: "one", which: "start" }]);
    expect(read(was)).toEqual(["a 09:20", "b 10:40", "end 12:00"]);
    expect(read(day)).toEqual(["a 09:00", "b 10:20", "end 11:40"]);
    expect(day?.plan.start).toBeNull();
  });

  it("has the day finish at its last stop, and nothing else on it move", () => {
    const [day] = shownDays([was], [{ kind: "end-removed", dayId: "one", which: "end" }]);
    expect(read(day)).toEqual(["a 09:20", "b 10:40"]);
    expect(day?.legs).toEqual(was.legs.slice(0, 2));
  });
});

describe("an end set", () => {
  const STATION = { providerPlaceId: "g-station", name: "Station", address: "Central", position: null };
  const PIER = { ...STATION, providerPlaceId: "g-pier", name: "Pier", position: { lat: -33.85, lng: 151.2 } };

  it("waits for the way to it, with no time yet, and is not on the map until it is looked up", () => {
    const was = drawn(plan("one", [A, B]));
    const [day] = shownDays([was], [setEnd([was], was.plan, "end", STATION)]);

    expect(read(was)).toEqual(["a 09:00", "b 10:20"]);
    expect(read(day)).toEqual(["a 09:00", "b 10:20", "...", "end ?"]);
    expect(day?.plan.end?.place).toMatchObject({ name: "Station", address: "Central" });
    expect([...(day?.waiting?.unplacedEnds ?? [])]).toEqual(["end"]);
    expect(day === undefined ? undefined : placedEnd(day, "end")).toBeNull();
  });

  it("is on the map at once when it was found with where it is", () => {
    const was = drawn(plan("one", [A]));
    const [day] = shownDays([was], [setEnd([was], was.plan, "start", PIER)]);

    expect(read(day)).toEqual(["...", "a 09:00?"]);
    expect(day?.waiting?.unplacedEnds.size).toBe(0);
    expect(day === undefined ? undefined : placedEnd(day, "start")?.place.position).toEqual(PIER.position);
  });

  it("is the trip's own place when the trip already goes there", () => {
    const was = drawn(plan("one", [A, B]));
    const own = { providerPlaceId: "g-a", name: "a", address: null, position: null };
    const change = setEnd([was], was.plan, "end", own);

    expect(change).toMatchObject({ placed: true, place: A.place });
    const [day] = shownDays([was], [change]);
    expect(day?.waiting?.unplacedEnds.size).toBe(0);
  });

  it("puts the way to it in doubt when it takes another end's place, whose time was not its own", () => {
    const was = drawn(plan("one", [A], { end: HOTEL }));
    const [day] = shownDays([was], [setEnd([was], was.plan, "end", PIER)]);

    expect(read(was)).toEqual(["a 09:00", "end 10:20"]);
    expect(read(day)).toEqual(["a 09:00", "...", "end ?"]);
  });

  it("is offered to the next day as its start, which takes it only when it has none", () => {
    const one = drawn(plan("one", [A]));
    const two = drawn(plan("two", [B], { date: "2026-12-02" }));
    const three = drawn(plan("three", [C], { date: "2026-12-03", start: HOTEL }));
    const days = [one, two, three];

    const [, next] = shownDays(days, [setEnd(days, one.plan, "end", STATION)]);
    expect(next?.plan.start?.place.name).toBe("Station");
    expect(read(next)).toEqual(["...", "b 09:00?"]);
    expect([...(next?.waiting?.unplacedEnds ?? [])]).toEqual(["start"]);

    const [, , last] = shownDays(days, [setEnd(days, two.plan, "end", STATION)]);
    expect(last).toBe(three);
  });

  it("comes to nothing once the server's day ends there, and offers nothing again", () => {
    const one = drawn(plan("one", [A], { end: { place: place("station") } }));
    const two = drawn(plan("two", [B], { date: "2026-12-02" }));
    const days = [one, two];

    expect(shownDays(days, [setEnd([], one.plan, "end", STATION)])).toBe(days);
  });
});

describe("a day added", () => {
  const CITY: DayCity = {
    providerPlaceId: "g-sydney",
    name: "Sydney",
    position: { lat: -33.87, lng: 151.21 },
    color: 2,
  };
  const ADDED = "0e7c4d8a-2b6f-4f1e-8d3a-5c9b7a1e2f40";

  it("is the day after the last, empty, leaving at 09:00 in the last day's city", () => {
    const days = [
      drawn(plan("one", [A])),
      drawn(plan("two", [B], { date: "2026-12-02", city: CITY, startAtMinutes: 600 })),
    ];
    const shown = shownDays(days, [{ kind: "day-added", dayId: ADDED }]);

    expect(shown).toHaveLength(3);
    expect(shown[0]).toBe(days[0]);
    expect(shown[1]).toBe(days[1]);
    expect(shown[2]?.plan).toEqual(plan(ADDED, [], { date: "2026-12-03", city: CITY }));
    expect(shown[2]?.computed.begins.minutesFromMidnight).toBe(9 * 60);
    expect(shown[2]?.waiting).toBeUndefined();
  });

  it("is the server's own days again once they have it", () => {
    const days = [drawn(plan("one", [A])), drawn(plan(ADDED, [], { date: "2026-12-02" }))];
    expect(shownDays(days, [{ kind: "day-added", dayId: ADDED }])).toBe(days);
  });

  it("takes a place before it is saved, timed at once", () => {
    const days = [drawn(plan("one", [A]))];
    const added = shownDays(days, [{ kind: "day-added", dayId: ADDED }]);
    const onIt = added[1]?.plan;
    const shown = shownDays(days, [
      { kind: "day-added", dayId: ADDED },
      ...(onIt === undefined ? [] : [addedStop("zoo", onIt, ZOO)]),
    ]);

    expect(read(shown[1])).toEqual(["zoo 09:00"]);
    expect(shown[1]?.plan.date).toBe("2026-12-02");
  });
});

describe("the trip's name", () => {
  it("is the last one given while it is being saved, and the trip's own otherwise", () => {
    const named = (title: string): UnsavedChange => ({ kind: "named", title });

    expect(shownTitle("Sydney", [])).toBe("Sydney");
    expect(shownTitle("Sydney", [named("Sydney in summer"), order("one", "ba"), named("Summer")])).toBe(
      "Summer",
    );
  });

  it("changes no day", () => {
    const days = [drawn(plan("one", [A, B]))];
    expect(shownDays(days, [{ kind: "named", title: "Summer" }])).toBe(days);
  });
});

describe("a day moved to another city", () => {
  const SYDNEY: DayCity = { providerPlaceId: "g-sydney", name: "Sydney", position: { lat: -33.87, lng: 151.21 }, color: 0 };
  const KATOOMBA: DayCity = { providerPlaceId: "g-katoomba", name: "Katoomba", position: { lat: -33.71, lng: 150.31 }, color: 1 };
  const in3Days = [
    drawn(plan("one", [A], { city: SYDNEY })),
    drawn(plan("two", [], { date: "2026-12-02", city: SYDNEY })),
    drawn(plan("three", [B], { date: "2026-12-03", city: SYDNEY })),
    drawn(plan("four", [], { date: "2026-12-04", city: SYDNEY })),
  ];
  const BLUE_MOUNTAINS = { providerPlaceId: "g-katoomba", name: "Katoomba" };

  it("takes the empty days after it in the same city with it, up to a planned one, in a colour of their own", () => {
    const shown = shownDays(in3Days, [movedToCity(in3Days, in3Days[0]?.plan ?? plan("x", []), BLUE_MOUNTAINS)]);

    expect(shown.map((day) => day.plan.city?.name)).toEqual(["Katoomba", "Katoomba", "Sydney", "Sydney"]);
    expect(shown.map((day) => day.plan.city?.color)).toEqual([1, 1, 0, 0]);
    expect(shown[2]).toBe(in3Days[2]);
    expect(shown[3]).toBe(in3Days[3]);
  });

  it("is in it by name at once, and where the day was until it has been looked up", () => {
    const [day] = shownDays(in3Days, [movedToCity(in3Days, in3Days[0]?.plan ?? plan("x", []), BLUE_MOUNTAINS)]);

    expect(day?.waiting?.cityUnplaced).toBe(true);
    expect(day?.plan.city?.position).toEqual(SYDNEY.position);
    expect(read(day)).toEqual(read(in3Days[0]));
  });

  it("is where the trip has the city when the trip already goes there", () => {
    const days = [...in3Days.slice(0, 3), drawn(plan("four", [], { date: "2026-12-04", city: KATOOMBA }))];
    const change = movedToCity(days, days[0]?.plan ?? plan("x", []), BLUE_MOUNTAINS);

    expect(change).toMatchObject({ placed: true, city: { position: KATOOMBA.position } });
    expect(shownDays(days, [change])[0]?.waiting?.cityUnplaced).toBe(false);
  });

  it("comes to nothing once the server's day is in the city", () => {
    const moved = in3Days.map((day, at) =>
      at < 2 ? drawn({ ...day.plan, city: KATOOMBA }) : day,
    );
    const change = movedToCity(in3Days, in3Days[0]?.plan ?? plan("x", []), BLUE_MOUNTAINS);

    expect(shownDays(moved, [change])).toBe(moved);
  });
});

describe("new dates", () => {
  const walked = [
    drawn(plan("one", [A, B])),
    drawn(plan("two", [], { date: "2026-12-02" })),
  ];
  const at = (
    startDate: string,
    endDate: string,
    addedDayIds: readonly string[] = [],
    stopsTakenOff: readonly string[] = [],
  ): UnsavedChange => ({
    kind: "dates",
    startDate,
    endDate,
    addedDayIds,
    stopsTakenOff,
  });

  it("put every day on the date of its place in the trip, walked and driven times exact", () => {
    const shown = shownDays(walked, [at("2026-12-08", "2026-12-09")]);

    expect(shown.map((day) => day.plan.date)).toEqual(["2026-12-08", "2026-12-09"]);
    expect(read(shown[0])).toEqual(["a 09:00", "b 10:20"]);
    expect(shown[0]?.computed.date).toBe("2026-12-08");
  });

  it("wait on public transport, which is caught on another day", () => {
    const days = [drawn(plan("one", [A, stop("b", { travelMode: "transit" }), C]))];
    const [day] = shownDays(days, [at("2026-12-08", "2026-12-08")]);

    expect(read(days[0])).toEqual(["a 09:00", "b 10:25", "c 11:45"]);
    expect(read(day)).toEqual(["a 09:00", "b 10:25?", "c 11:45?"]);
  });

  it("add empty days at the end, by the names they were given, in the last day's city", () => {
    const shown = shownDays(walked, [at("2026-12-01", "2026-12-04", ["three", "four"])]);

    expect(shown.map((day) => [day.plan.id, day.plan.date, day.plan.stops.length])).toEqual([
      ["one", "2026-12-01", 2],
      ["two", "2026-12-02", 0],
      ["three", "2026-12-03", 0],
      ["four", "2026-12-04", 0],
    ]);
    expect(shown[0]).toBe(walked[0]);
  });

  it("take empty days off the end", () => {
    expect(shownDays(walked, [at("2026-12-01", "2026-12-01")]).map((day) => day.plan.id)).toEqual(["one"]);
  });

  it("take planned days off the end at once, with the stops they were said to take", () => {
    const three = [...walked, drawn(plan("three", [C, D], { date: "2026-12-03" }))];
    const shown = shownDays(three, [at("2026-12-01", "2026-12-01", [], ["c", "d"])]);

    expect(shown.map((day) => day.plan.id)).toEqual(["one"]);
    expect(shown[0]).toBe(walked[0]);
  });

  it("come to nothing where a day they take off has a stop they were not said to take", () => {
    const planned = [walked[1], walked[0]].flatMap((day) => (day === undefined ? [] : [day]));
    expect(shownDays(planned, [at("2026-12-01", "2026-12-01")])).toBe(planned);
    expect(shownDays(planned, [at("2026-12-01", "2026-12-01", [], ["a"])])).toBe(planned);
  });

  it("are said as the days on the screen come to them, a stop still being added included", () => {
    const adding = addedStop("zoo", plan("two", [], { date: "2026-12-02" }), ZOO);
    const days = shownDays(walked, [adding]);
    let named = 0;
    const longer = newDates(days, "2026-12-01", "2026-12-04", () => `new-${String((named += 1))}`);
    const shorter = newDates(days, "2026-12-08", "2026-12-08", () => "never");

    expect(longer).toEqual(at("2026-12-01", "2026-12-04", ["new-1", "new-2"]));
    expect(shorter).toEqual(at("2026-12-08", "2026-12-08", [], ["zoo"]));
    expect(shownDays(walked, [adding, shorter]).map((day) => [day.plan.id, day.plan.date])).toEqual([
      ["one", "2026-12-08"],
    ]);
  });

  it("come to nothing once the server's days are on them", () => {
    expect(shownDays(walked, [at("2026-12-01", "2026-12-02")])).toBe(walked);
  });
});

describe("a day started over", () => {
  const busy = drawn(
    plan("one", [A, B], { start: HOTEL, end: HOTEL, startAtMinutes: 10 * 60, endTravelMode: "drive" }),
  );
  const other = drawn(plan("two", [C], { date: "2026-12-02" }));
  const reset: UnsavedChange = { kind: "day-reset", dayId: "one", stopsTakenOff: ["a", "b"] };

  it("is empty and leaves at 09:00 at once, on its date and in its place", () => {
    const shown = shownDays([busy, other], [reset]);

    expect(shown[0]?.plan).toEqual({
      ...busy.plan,
      stops: [],
      start: null,
      end: null,
      startAtMinutes: 9 * 60,
      endTravelMode: "walk",
    });
    expect(shown[0]?.computed.stops).toEqual([]);
    expect(shown[1]).toBe(other);
  });

  it("keeps what is put on it after", () => {
    const [day] = shownDays([busy], [reset, addedStop("zoo", busy.plan, ZOO)]);

    expect(day?.plan.stops.map((one) => one.id)).toEqual(["zoo"]);
  });

  it("comes to nothing once the server's day is started over", () => {
    const days = [drawn(plan("one", [])), other];
    expect(shownDays(days, [reset])).toBe(days);
  });

  it("comes to nothing where the day has a stop the question did not say comes off", () => {
    const days = [drawn(plan("one", [A, B, C])), other];
    expect(shownDays(days, [reset])).toBe(days);
  });
});

describe("a day taken off", () => {
  const gone: UnsavedChange = { kind: "day-deleted", dayId: "one", stopsTakenOff: ["a", "b"] };

  it("goes with what is on it, every day after it a day earlier and the trip keeping its first date", () => {
    const days = [
      drawn(plan("one", [A, B])),
      drawn(plan("two", [], { date: "2026-12-02" })),
      drawn(plan("three", [C, D], { date: "2026-12-03" })),
    ];
    const shown = shownDays(days, [gone]);

    expect(shown.map((day) => [day.plan.id, day.plan.date])).toEqual([
      ["two", "2026-12-01"],
      ["three", "2026-12-02"],
    ]);
    // Walked, so as long on any day.
    expect(read(shown[1])).toEqual(read(days[2]));
  });

  it("asks again about public transport on the days after it, caught on another day", () => {
    const days = [
      drawn(plan("one", [])),
      drawn(plan("two", [A, stop("b", { travelMode: "transit" }), C], { date: "2026-12-02" })),
    ];
    const [day] = shownDays(days, [gone]);

    expect(read(days[1])).toEqual(["a 09:00", "b 10:25", "c 11:45"]);
    expect(read(day)).toEqual(["a 09:00", "b 10:25?", "c 11:45?"]);
  });

  it("leaves the days before it as they were", () => {
    const days = [drawn(plan("zero", [A])), drawn(plan("one", [B], { date: "2026-12-02" }))];
    const shown = shownDays(days, [gone]);

    expect(shown).toHaveLength(1);
    expect(shown[0]).toBe(days[0]);
  });

  it("never takes the trip's only day, which the server turns away", () => {
    const days = [drawn(plan("one", [A]))];
    expect(shownDays(days, [gone])).toBe(days);
  });

  it("comes to nothing once the server's days are on it", () => {
    const days = [drawn(plan("two", [A]))];
    expect(shownDays(days, [gone])).toBe(days);
  });

  it("comes to nothing where the day has a stop the question did not say goes with it", () => {
    const days = [drawn(plan("one", [A, C])), drawn(plan("two", [], { date: "2026-12-02" }))];
    expect(shownDays(days, [gone])).toBe(days);
  });
});

describe("two days swapped", () => {
  const three = [
    drawn(plan("one", [A, B])),
    drawn(plan("two", [], { date: "2026-12-02" })),
    drawn(plan("three", [C, stop("d", { travelMode: "transit" })], { date: "2026-12-03" })),
  ];
  const swap: UnsavedChange = {
    kind: "swapped",
    dayId: "one",
    withDayId: "three",
    from: { day: 0, withDay: 2 },
  };

  it("take each other's places and dates at once, the day between them left as it is", () => {
    const shown = shownDays(three, [swap]);

    expect(shown.map((day) => [day.plan.id, day.plan.date])).toEqual([
      ["three", "2026-12-01"],
      ["two", "2026-12-02"],
      ["one", "2026-12-03"],
    ]);
    expect(shown[1]).toBe(three[1]);
    // Walked, so as long on any day; public transport is asked about again.
    expect(read(shown[2])).toEqual(read(three[0]));
    expect(read(three[2])).toEqual(["c 09:00", "d 10:25"]);
    expect(read(shown[0])).toEqual(["c 09:00", "d 10:25?"]);
  });

  it("come to nothing once the server's days are swapped, rather than being swapped back", () => {
    const swapped = [
      drawn(plan("three", [C], { date: "2026-12-01" })),
      drawn(plan("two", [], { date: "2026-12-02" })),
      drawn(plan("one", [A, B], { date: "2026-12-03" })),
    ];
    expect(shownDays(swapped, [swap])).toBe(swapped);
  });

  it("change places wherever they are, when a day taken off before them has moved them up", () => {
    const four = [drawn(plan("zero", [], { date: "2026-11-30" })), ...three];
    const later: UnsavedChange = { ...swap, from: { day: 1, withDay: 3 } };
    const gone: UnsavedChange = { kind: "day-deleted", dayId: "zero", stopsTakenOff: [] };

    expect(shownDays(four, [later, gone]).map((day) => day.plan.id)).toEqual(["three", "two", "one"]);
  });
});

describe("how long a stop lasts", () => {
  const longer = { kind: "stay", stopId: "a", stayMinutes: 90 } as const;

  it("moves every time after it at once, on a day walked and driven", () => {
    const was = drawn(plan("one", [A, stop("b", { travelMode: "drive" }), C], { end: HOTEL }));
    const [day] = shownDays([was], [longer]);

    expect(read(was)).toEqual(["a 09:00", "b 10:10", "c 11:30", "end 12:50"]);
    expect(read(day)).toEqual(["a 09:00", "b 10:40", "c 12:00", "end 13:20"]);
    expect(day?.computed.stops[0]?.stayMinutes).toBe(90);
    expect(day?.computed.stops[0]?.departure?.minutesFromMidnight).toBe(10 * 60 + 30);
  });

  it("is certain only as far as public transport that is now caught at another time", () => {
    const was = drawn(plan("one", [A, B, stop("c", { travelMode: "transit" }), D]));
    const [day] = shownDays([was], [longer]);

    // What it took before times the rest for now.
    expect(read(day)).toEqual(["a 09:00", "b 10:50", "c 12:15?", "d 13:35?"]);
    expect([...(day?.waiting?.legs ?? [])]).toEqual([]);
    expect([...(day?.waiting?.retimed ?? [])]).toEqual([0, 1, 2]);
  });

  it("finds the conflicts it makes, and lets go of the ones it mends", () => {
    const open = [{ opensAt: 9 * 60, closesAt: 11 * 60 + 30 }];
    const hours: WeeklyOpeningHours = { 0: open, 1: open, 2: open, 3: open, 4: open, 5: open, 6: open };
    const was = drawn(plan("one", [A, stop("m", { place: place("m", hours) })]));
    const kinds = (stayMinutes: number): readonly string[] =>
      (shownDays([was], [{ ...longer, stayMinutes }])[0]?.computed.conflicts ?? []).map(
        (conflict) => conflict.kind,
      );
    expect(kinds(60)).toEqual([]);
    expect(kinds(90)).toEqual(["stay-overruns-close"]);
    expect(kinds(180)).toEqual(["arrives-after-close"]);
  });

  it("is the server's own day once it lasts that long", () => {
    const days = [drawn(plan("one", [stop("a", { stayMinutes: 90 }), B]))];
    expect(shownDays(days, [longer])).toBe(days);
  });
});

describe("how a leg is travelled", () => {
  const was = drawn(plan("one", [A, B, C], { end: HOTEL }));
  const to = (stopId: string | null, mode: TravelMode): UnsavedChange => ({
    kind: "way",
    dayId: "one",
    stopId,
    mode,
  });

  it("takes as long as that way was already known to", () => {
    expect(read(was)).toEqual(["a 09:00", "b 10:20", "c 11:40", "end 13:00"]);
    expect(read(shownDays([was], [to("b", "drive")])[0])).toEqual([
      "a 09:00",
      "b 10:10",
      "c 11:30",
      "end 12:50",
    ]);
    expect(read(shownDays([was], [to(null, "drive")])[0])).toEqual([
      "a 09:00",
      "b 10:20",
      "c 11:40",
      "end 12:50",
    ]);
  });

  it("is the one chosen on the leg, and the one its link to Google Maps opens on", () => {
    const [day] = shownDays([was], [to("b", "drive")]);
    const zone = "Australia/Sydney";
    const leaves = (index: number): number => was.computed.legs[index]?.departure?.epochMinutes ?? 0;

    expect(day?.legs.map((leg) => leg.chosen)).toEqual(["drive", "walk", "walk"]);
    expect(day?.computed.legs[0]?.mode).toBe("drive");
    expect(day?.legs[0]?.options).toBe(was.legs[0]?.options);
    expect(day?.legs.slice(0, 2).map((leg) => leg.directions)).toEqual([
      directionsUrl(A.place, B.place, "drive", { epochMinutes: leaves(0), timeZone: zone }),
      // The walk after it is set out on ten minutes sooner.
      directionsUrl(B.place, C.place, "walk", { epochMinutes: leaves(1) - 10, timeZone: zone }),
    ]);
  });

  it("is certain for public transport asked about at the moment it is caught, and waits otherwise", () => {
    expect(read(shownDays([was], [to("b", "transit")])[0])).toEqual([
      "a 09:00",
      "b 10:25",
      "c 11:45",
      "end 13:05",
    ]);
    expect(
      read(shownDays([was], [{ kind: "stay", stopId: "a", stayMinutes: 75 }, to("b", "transit")])[0]),
    ).toEqual(["a 09:00", "b 10:40?", "c 12:00?", "end 13:20?"]);
  });

  /** A day with another answer for one way of covering its first leg, or none for null. */
  function answering(day: PlannedDay, mode: TravelMode, minutes: number | null): PlannedDay {
    const [first, ...rest] = day.legs;
    const options = (first?.options ?? []).map((option) =>
      option.mode === mode
        ? { ...option, durationMinutes: minutes, distanceMeters: minutes === null ? null : 4000 }
        : option,
    );
    return first === undefined ? day : { ...day, legs: [{ ...first, options }, ...rest] };
  }

  it("times a day that could not be timed the way it was", () => {
    const stuck = drawn(plan("one", [A, B, C]), [0]);
    expect(read(stuck)).toEqual(["a 09:00", "b ", "c "]);

    const [day] = shownDays([answering(stuck, "drive", 10)], [to("b", "drive")]);
    expect(read(day)).toEqual(["a 09:00", "b 10:10", "c 11:30"]);
    expect(day?.computed.conflicts).toEqual([]);
  });

  it("leaves no time after it when it turns out not to run", () => {
    // Chosen while it was offered, before the page came back without it.
    const [day] = shownDays([answering(was, "transit", null)], [to("b", "transit")]);
    expect(read(day)).toEqual(["a 09:00", "b ", "c ", "end "]);
    expect(day?.computed.conflicts.map((conflict) => conflict.kind)).toEqual(["unresolved-leg"]);
    expect(day?.legs[1]?.directions).toBe(directionsUrl(B.place, C.place, "walk"));
  });

  it("is in doubt again once the two places it joins have changed", () => {
    const [day] = shownDays([was], [to("b", "drive"), order("one", "bac")]);
    expect(read(day)).toEqual(["b 09:00", "...", "a 09:00?", "...", "c 11:40?", "end 13:00?"]);
  });
});

describe("when a day leaves", () => {
  const atTen = { kind: "leaves", dayId: "one", startAtMinutes: 10 * 60 } as const;

  it("moves the whole day at once, and no other", () => {
    const days = [
      drawn(plan("one", [A, B], { start: HOTEL, end: HOTEL })),
      drawn(plan("two", [C])),
    ];
    const shown = shownDays(days, [atTen]);
    expect(read(shown[0])).toEqual(["a 10:20", "b 11:40", "end 13:00"]);
    expect(shown[0]?.computed.begins.minutesFromMidnight).toBe(10 * 60);
    expect(shown[1]).toBe(days[1]);
  });

  it("is read on the clock of a day that loses an hour", () => {
    const spring = drawn(plan("one", [A, B], { date: "2026-10-04" }));
    const [day] = shownDays([spring], [{ ...atTen, startAtMinutes: 2 * 60 + 30 }]);
    expect(read(day)).toEqual(["a 03:30", "b 04:50"]);
  });
});

/** The same numbers every time, so a case that fails can be looked at again. */
type Chance = (below: number) => number;

function chance(seed: number): Chance {
  let state = seed * 7919;
  return (below) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor((state / 2147483648) * below);
  };
}

const notAsked = () => Promise.reject(new Error("Nothing here asks for this."));

/**
 * Walks and drives that take as long whenever they are made, and public
 * transport that runs to a timetable and now and then does not run at all.
 */
const TIMETABLED: TravelProvider = {
  name: "timetabled",
  estimate: ({ from, to, mode, departAt }) => {
    const apart = Math.round(Math.hypot(from.lat - to.lat, from.lng - to.lng) * 10);
    const quarter = departAt === null ? 0 : Math.floor(departAt / 15);
    const takes = { walk: apart * 4, drive: apart + 3, transit: apart + 6 + (quarter % 4) * 7 };
    const runs = { walk: true, drive: apart % 7 !== 3, transit: quarter % 9 !== 4 };
    return Promise.resolve(
      runs[mode]
        ? {
            status: "resolved",
            estimate: {
              mode,
              durationMinutes: takes[mode],
              distanceMeters: apart * 100,
              source: "google-routes",
              path: null,
              rides: null,
            },
          }
        : { status: "unresolved", reason: "no-route" },
    );
  },
};

/**
 * A trip in memory, changed by the services that change a stored one, and its
 * page as it is drawn from that.
 */
function tripWith(stored: readonly DayPlan[], world: ReadonlyMap<string, Place>, named = "Trip") {
  let days = stored;
  let title = named;
  const places = new Map<string, Place>();
  /** Every place the trip holds, as storage keeps one for each place it is given. */
  const held = (providerPlaceId: string): Place | undefined =>
    places.get(providerPlaceId) ??
    days
      .flatMap((day) => [
        ...day.stops.map((one) => one.place),
        ...[day.start, day.end].flatMap((end) => (end === null ? [] : [end.place])),
      ])
      .find((one) => one.providerPlaceId === providerPlaceId);
  const asked = { slug: "amber-quay-4k7n2q9mrv", editKeyHash: "b7f1c0d4e5a6" };
  const trip = (): Trip => ({
    id: "trip",
    slug: asked.slug,
    title,
    timeZone: "Australia/Sydney",
    userId: null,
    centre: null,
    cityName: null,
    days,
    revision: 0,
  });
  const onDay = (dayId: string, change: (day: DayPlan) => DayPlan): void => {
    days = days.map((day) => (day.id === dayId ? change(day) : day));
  };
  const onStop = (stopId: string, change: (one: Stop) => readonly Stop[]): void => {
    days = days.map((day) => ({
      ...day,
      stops: day.stops.flatMap((one) => (one.id === stopId ? change(one) : [one])),
    }));
  };
  const repository: TripRepository = {
    findBySlug: () => Promise.resolve(trip()),
    findEditKeyHash: () => Promise.resolve(asked.editKeyHash),
    findRevision: () => Promise.resolve(0),
    findPlaceByProviderId: (_slug, id) => Promise.resolve(held(id) ?? null),
    addStop: ({ dayId, stopId = "", place: at, stayMinutes, travelMode }) => {
      const one: Stop = { id: stopId, place: at, stayMinutes, travelMode, note: null };
      onDay(dayId, (day) => ({ ...day, stops: [...day.stops, one] }));
      return Promise.resolve({ status: "added" });
    },
    setDayEndpoint: ({ dayId, which, place: at }) => {
      onDay(dayId, (day) => ({ ...day, [which]: at === null ? null : { place: at } }));
      return Promise.resolve({ status: "set" });
    },
    setDayStart: ({ dayId, startAtMinutes }) => {
      onDay(dayId, (day) => ({ ...day, startAtMinutes }));
      return Promise.resolve({ status: "set" });
    },
    setLegMode: ({ dayId, stopId, mode }) => {
      if (stopId === null) {
        onDay(dayId, (day) => ({ ...day, endTravelMode: mode }));
      } else {
        onStop(stopId, (one) => [{ ...one, travelMode: mode }]);
      }
      return Promise.resolve({ status: "set" });
    },
    updateStop: ({ stopId, stayMinutes, note }) => {
      onStop(stopId, (one) => [
        {
          ...one,
          ...(stayMinutes === undefined ? {} : { stayMinutes }),
          ...(note === undefined ? {} : { note }),
        },
      ]);
      return Promise.resolve({ status: "changed" });
    },
    removeStop: ({ stopId }) => {
      onStop(stopId, () => []);
      return Promise.resolve({ status: "changed" });
    },
    arrangeStops: ({ orders }) => {
      days = withStopOrders(days, orders);
      return Promise.resolve({ status: "changed" });
    },
    create: notAsked,
    updateSettings: (update) => {
      title = update.title;
      const last = days[days.length - 1];
      const added = Array.from({ length: Math.max(0, update.dayCount - days.length) }, (_unused, at) =>
        plan(update.addedDayIds?.[at] ?? `stored-${String(days.length + at)}`, [], {
          startAtMinutes: update.startAtMinutes,
          city: last?.city ?? null,
        }),
      );
      days = [...days, ...added]
        .slice(0, update.dayCount)
        .map((day, position) => ({ ...day, date: addDays(update.startDate, position) }));
      return Promise.resolve({ status: "updated" });
    },
    delete: notAsked,
    setDayCity: ({ dayIds, city: at, colors }) => {
      const moving = new Set(dayIds);
      days = days.map((day) => {
        const now = moving.has(day.id) ? at : day.city;
        return now === null ? day : { ...day, city: { ...now, color: colors[cityKey(now)] ?? 0 } };
      });
      return Promise.resolve({ status: "set" });
    },
    swapDays: ({ dayId, withDayId, colors }) => {
      const first = days[0];
      const at = days.findIndex((day) => day.id === dayId);
      const other = days.findIndex((day) => day.id === withDayId);
      const one = days[at];
      const two = days[other];
      if (first === undefined || one === undefined || two === undefined) {
        return Promise.resolve({ status: "refused" });
      }
      // Each takes the other's place and its date, and every city keeps its colour.
      days = days
        .map((day, position) => (position === at ? two : position === other ? one : day))
        .map((day, position) => ({
          ...day,
          date: addDays(first.date, position),
          city: day.city === null ? null : { ...day.city, color: colors[cityKey(day.city)] ?? day.city.color },
        }));
      return Promise.resolve({ status: "swapped" });
    },
    clearDay: ({ dayId, startAtMinutes }) => {
      if (days.every((day) => day.id !== dayId)) {
        return Promise.resolve({ status: "refused" });
      }
      onDay(dayId, (day) => ({
        ...day,
        stops: [],
        start: null,
        end: null,
        startAtMinutes,
        endTravelMode: "walk",
      }));
      return Promise.resolve({ status: "cleared" });
    },
    deleteDay: ({ dayId, colors }) => {
      const first = days[0];
      if (first === undefined || days.every((day) => day.id !== dayId)) {
        return Promise.resolve({ status: "refused" });
      }
      if (days.length < 2) {
        return Promise.resolve({ status: "only-day" });
      }
      // The trip keeps its first date, and each city the colour it is written with.
      days = days
        .filter((day) => day.id !== dayId)
        .map((day, position) => ({
          ...day,
          date: addDays(first.date, position),
          city: day.city === null ? null : { ...day.city, color: colors[cityKey(day.city)] ?? day.city.color },
        }));
      return Promise.resolve({ status: "deleted" });
    },
  };
  const provider: PlacesProvider = {
    name: "the world",
    search: notAsked,
    nearby: notAsked,
    landmarks: notAsked,
    details: (providerPlaceId) => {
      const found = world.get(providerPlaceId);
      return Promise.resolve(found === undefined ? null : { ...found, timeZone: null });
    },
    card: notAsked,
    photo: notAsked,
  };
  const travelFor = () => Promise.resolve(TIMETABLED);

  const save = (change: UnsavedChange): Promise<{ readonly status: string }> => {
    switch (change.kind) {
      case "added": {
        const { dayId, stop: one } = change;
        places.set(one.place.id, one.place);
        return addStopFromSearch(
          { ...asked, dayId, stopId: one.id, providerPlaceId: one.place.id, session: null },
          repository,
          provider,
          travelFor,
        );
      }
      case "arranged":
        return arrangeStops({ ...asked, orders: change.orders }, repository, travelFor);
      case "removed":
        return removeStop({ ...asked, stopId: change.stopId }, repository, travelFor);
      case "end-removed":
        return setDayEndpoint(
          { ...asked, ...change, providerPlaceId: null, session: null },
          repository,
          provider,
          travelFor,
        );
      case "stay":
        return setStopStay({ ...asked, ...change }, repository);
      case "way":
        return setLegMode({ ...asked, ...change }, repository);
      case "leaves":
        return setDayStart({ ...asked, ...change }, repository);
      case "note":
        return setStopNote({ ...asked, ...change }, repository);
      case "end-set": {
        const { dayId, which, place: at } = change;
        return setDayEndpoint(
          { ...asked, dayId, which, providerPlaceId: at.providerPlaceId ?? at.id, session: null },
          repository,
          provider,
          travelFor,
        );
      }
      case "day-added":
        return addDay({ ...asked, dayId: change.dayId }, repository);
      case "named":
        return renameTrip({ ...asked, title: change.title }, repository);
      case "city-set":
        return setDayCity(
          { ...asked, dayId: change.dayId, providerPlaceId: change.city.providerPlaceId },
          repository,
          provider,
        );
      case "dates":
        return setTripDates({ ...asked, ...change }, repository);
      case "day-reset":
        return clearDay(
          { ...asked, dayId: change.dayId, stopsTakenOff: change.stopsTakenOff },
          repository,
        );
      case "day-deleted":
        return deleteDay(
          { ...asked, dayId: change.dayId, stopsTakenOff: change.stopsTakenOff },
          repository,
        );
      case "swapped":
        return swapDays(
          { ...asked, dayId: change.dayId, withDayId: change.withDayId, from: change.from },
          repository,
        );
    }
  };
  return {
    save,
    page: () => computeTrip(trip(), TIMETABLED),
    stored: () => days,
    title: () => title,
  };
}

/** Somewhere, open some of the time, or no one knows when. */
function somewhere(id: string, random: Chance): Place {
  const opensAt = 9 * 60 + random(4) * 30;
  const open = [{ opensAt, closesAt: opensAt + 120 + random(5) * 60 }];
  return {
    ...place(id, random(2) === 0 ? null : { 0: open, 1: open, 2: [], 3: open, 4: open, 5: open, 6: open }),
    position: { lat: random(30) / 10, lng: random(30) / 10 },
  };
}

function someDay(id: string, random: Chance, date: string): DayPlan {
  const way = (): TravelMode => TRAVEL_MODES[random(3)] ?? "walk";
  const end = (): DayEndpoint | null =>
    random(2) === 0 ? null : { place: somewhere(`${id}-hotel`, random) };
  const stops = Array.from({ length: random(6) }, (_unused, at) =>
    stop(`${id}${String(at)}`, {
      place: somewhere(`${id}${String(at)}`, random),
      stayMinutes: random(5) * 30,
      travelMode: way(),
    }),
  );
  return plan(id, stops, { date, start: end(), end: end(), endTravelMode: way() });
}

/** Something a traveller could do to the days as they are on the screen, or undefined. */
function somethingDone(
  days: readonly ShownDay[],
  random: Chance,
  id: string,
  world: Map<string, Place>,
): UnsavedChange | undefined {
  const day = days[random(days.length)];
  const one = day?.plan.stops[random(day.plan.stops.length)];
  if (day === undefined) {
    return undefined;
  }
  const dayId = day.plan.id;
  switch (random(17)) {
    case 0:
      // Opening hours are known once the place has been looked up, and not before.
      return addedStop(id, day.plan, {
        providerPlaceId: id,
        name: id,
        address: null,
        position: { lat: random(30) / 10, lng: random(30) / 10 },
      });
    case 1:
    case 2: {
      const onto = days[random(days.length)]?.plan ?? day.plan;
      const move = { stopId: one?.id ?? "", dayId: onto.id, toPosition: random(6) };
      const orders = ordersAfterMove(days.map((each) => each.plan), move);
      return { kind: "arranged", orders };
    }
    case 3:
      return one === undefined ? undefined : { kind: "removed", stopId: one.id };
    case 4:
      return one === undefined
        ? undefined
        : { kind: "stay", stopId: one.id, stayMinutes: random(7) * 25 };
    case 5: {
      const at = random(day.legs.length);
      const leg = day.waiting?.legs.has(at) === true ? undefined : day.legs[at];
      const mode = TRAVEL_MODES[random(3)] ?? "walk";
      const offered = leg?.options.some((way) => way.mode === mode && way.durationMinutes !== null);
      return leg === undefined || offered !== true
        ? undefined
        : {
            kind: "way",
            dayId,
            stopId: leg.target.kind === "stop" ? leg.target.stopId : null,
            mode,
          };
    }
    case 6:
      return { kind: "leaves", dayId, startAtMinutes: 7 * 60 + random(20) * 15 };
    case 7:
      return one === undefined
        ? undefined
        : { kind: "note", stopId: one.id, note: random(3) === 0 ? null : `Note ${id}` };
    case 8:
      return { kind: "end-removed", dayId, which: random(2) === 0 ? "start" : "end" };
    case 9:
    case 10: {
      // A place the trip goes to already, or one found in a search, from a
      // row, which says nothing of where it is, or from its sheet, which does.
      const which = random(2) === 0 ? "start" : "end";
      const there = random(3) === 0 ? one?.place : undefined;
      const found = somewhere(id, random);
      const chosen =
        there === undefined || there.providerPlaceId === null
          ? {
              providerPlaceId: found.providerPlaceId ?? id,
              name: found.name,
              address: found.address,
              position: random(2) === 0 ? null : found.position,
            }
          : { providerPlaceId: there.providerPlaceId, name: there.name, address: null, position: null };
      world.set(found.providerPlaceId ?? id, found);
      const change = setEnd(days, day.plan, which, chosen);
      // The planner sends nothing for a place the end is at already.
      return day.plan[which]?.place.providerPlaceId === change.place.providerPlaceId
        ? undefined
        : change;
    }
    case 11: {
      // A city the trip goes to already, or one found in the city search.
      const city = CITIES[random(CITIES.length)];
      if (city === undefined || sameCity(day.plan.city, city)) {
        return undefined;
      }
      world.set(city.providerPlaceId, {
        id: city.providerPlaceId,
        providerPlaceId: city.providerPlaceId,
        name: city.name,
        address: null,
        position: city.position,
        openingHours: null,
      });
      return movedToCity(days, day.plan, city);
    }
    case 12: {
      // Longer, shorter or as long, from another day or the same one, taking
      // whatever is on the days that go.
      const count = Math.max(1, days.length + random(3) - 1);
      const startDate = addDays(days[0]?.plan.date ?? "2026-12-01", random(5) - 2);
      let named = 0;
      return newDates(days, startDate, addDays(startDate, count - 1), () => `${id}-day${String((named += 1))}`);
    }
    case 14:
      // Offered only on a day with something to start over.
      return day.plan.stops.length > 0 ||
        day.plan.start !== null ||
        day.plan.end !== null ||
        day.plan.startAtMinutes !== 9 * 60
        ? { kind: "day-reset", dayId, stopsTakenOff: day.plan.stops.map((each) => each.id) }
        : undefined;
    case 16: {
      // Two days dragged onto each other in the strip.
      const other = random(days.length);
      const with_ = days[other];
      const at = days.indexOf(day);
      return with_ === undefined || other === at
        ? undefined
        : { kind: "swapped", dayId, withDayId: with_.plan.id, from: { day: at, withDay: other } };
    }
    case 15:
      // A trip's only day is never offered to be deleted.
      return days.length > 1
        ? { kind: "day-deleted", dayId, stopsTakenOff: day.plan.stops.map((each) => each.id) }
        : undefined;
    default:
      return days.length < 4 && random(3) !== 0
        ? { kind: "day-added", dayId: `day-${id}` }
        : { kind: "named", title: `Trip ${id}` };
  }
}

/** The cities a day can be moved to: the one the trip opened in, and two more. */
const CITIES: readonly { readonly providerPlaceId: string; readonly name: string; readonly position: { readonly lat: number; readonly lng: number } }[] = [
  { providerPlaceId: "g-sydney", name: "Sydney", position: { lat: -33.87, lng: 151.21 } },
  { providerPlaceId: "g-katoomba", name: "Katoomba", position: { lat: -33.71, lng: 150.31 } },
  { providerPlaceId: "g-newcastle", name: "Newcastle", position: { lat: -32.93, lng: 151.78 } },
];

/** Everything a day says without a doubt about it, to be held against the same day once it is saved. */
function certainties(day: ShownDay, about: ShownDay = day) {
  const { waiting } = about;
  const sure = (stopId: string): boolean => waiting?.stops.has(stopId) !== true;
  const { stops, conflicts, begins, ends } = day.computed;
  const first = day.plan.start === null ? 0 : -1;
  const { city } = day.plan;
  return {
    date: day.plan.date,
    city:
      city === null
        ? null
        : {
            providerPlaceId: city.providerPlaceId,
            color: city.color,
            position: waiting?.cityUnplaced === true ? "in doubt" : city.position,
          },
    order: stops.map((one) => one.stopId),
    stays: stops.map((one) => one.stayMinutes),
    begins,
    ends: waiting?.end === true ? "in doubt" : ends,
    times: stops.map((one) => (sure(one.stopId) ? [one.arrival, one.departure] : "in doubt")),
    conflicts: conflicts.filter((one) => "stopId" in one && sure(one.stopId)),
    legs: day.legs.map((leg, index) => {
      if (waiting?.legs.has(index) === true) {
        return "in doubt";
      }
      const retimed = waiting?.retimed.has(index) === true;
      const from = stops[index + first]?.stopId;
      return {
        chosen: leg.chosen,
        target: leg.target,
        options: leg.options.filter((option) => option.mode !== "transit" || !retimed),
        directions: from === undefined || sure(from) ? leg.directions : "in doubt",
      };
    }),
  };
}

describe("what is drawn as certain", () => {
  it("is what the server says once every change is saved, however they were made", async () => {
    let drawnSure = 0;
    for (let seed = 1; seed <= 80; seed += 1) {
      const random = chance(seed);
      const world = new Map<string, Place>();
      const sydney: DayCity = {
        providerPlaceId: "g-sydney",
        name: "Sydney",
        position: { lat: -33.87, lng: 151.21 },
        color: 0,
      };
      const server = tripWith(
        ["m", "n"].map((id, at) => ({
          ...someDay(id, random, addDays("2026-12-01", at)),
          city: sydney,
        })),
        world,
      );
      let page = await server.page();
      let unsaved: readonly UnsavedChange[] = [];

      for (let turn = 0; turn < 8; turn += 1) {
        const done = somethingDone(shownDays(page, unsaved), random, `new${String(turn)}`, world);
        unsaved = done === undefined ? unsaved : [...unsaved, done];
        const [oldest, ...rest] = unsaved;
        if (oldest !== undefined && random(3) === 0) {
          await server.save(oldest);
          page = await server.page();
          unsaved = rest;
        }

        const shown = shownDays(page, unsaved);
        const later = tripWith(server.stored(), world, server.title());
        for (const change of unsaved) {
          await later.save(change);
        }
        const settled = await later.page();
        expect(settled, `seed ${String(seed)}, turn ${String(turn)}`).toHaveLength(shown.length);
        expect(shownTitle(server.title(), unsaved)).toBe(later.title());
        shown.forEach((day, at) => {
          const once = settled[at];
          if (once === undefined) {
            throw new Error("A day went missing.");
          }
          expect(certainties(day), `seed ${String(seed)}, turn ${String(turn)}`).toEqual(
            certainties(once, day),
          );
          drawnSure += day.waiting === undefined ? 0 : day.plan.stops.length - day.waiting.stops.size;
        });
      }
    }
    // Most of a changed day is known at once, or there would be little to show.
    expect(drawnSure).toBeGreaterThan(500);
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

describe("sameOnTheMap", () => {
  const was = drawn(plan("one", [A, B, C], { end: HOTEL }));
  const after = (...changes: readonly UnsavedChange[]): ShownDay => shownDays([was], changes)[0] ?? was;

  it("holds while only times have moved, and for the page drawn from that", () => {
    const longer = after(
      { kind: "stay", stopId: "a", stayMinutes: 90 },
      { kind: "leaves", dayId: "one", startAtMinutes: 600 },
    );
    const saved = drawn(
      plan("one", [stop("a", { stayMinutes: 90 }), B, C], { end: HOTEL, startAtMinutes: 600 }),
    );
    expect(sameOnTheMap(longer, was)).toBe(true);
    expect(sameOnTheMap(saved, was)).toBe(true);
  });

  it("does not once a way, a number, a place or a road is another", () => {
    const way = { kind: "way", dayId: "one", mode: "drive" } as const;
    const [first, ...rest] = was.legs;
    const road = (lat: number): ShownDay => ({
      ...was,
      legs: first === undefined ? [] : [
        { ...first, options: first.options.map((one) => ({ ...one, path: [{ lat, lng: 151 }] })) },
        ...rest,
      ],
    });

    expect(sameOnTheMap(after({ ...way, stopId: "b" }), was)).toBe(false);
    expect(sameOnTheMap(after({ ...way, stopId: null }), was)).toBe(false);
    expect(sameOnTheMap(after(order("one", "bac")), was)).toBe(false);
    expect(sameOnTheMap(after({ kind: "removed", stopId: "c" }), was)).toBe(false);
    expect(sameOnTheMap(after({ kind: "end-removed", dayId: "one", which: "end" }), was)).toBe(false);
    expect(sameOnTheMap(road(-33), was)).toBe(false);
    expect(sameOnTheMap(road(-33), road(-34))).toBe(false);
    expect(sameOnTheMap(road(-33), road(-33))).toBe(true);
  });
});
