import type { DayId, DayPlan } from "@/core/model/day";
import type { LegResolution, TravelMode } from "@/core/model/leg";
import type { LatLng } from "@/core/model/place";
import type { Stop, StopId } from "@/core/model/stop";
import { DEFAULT_STAY_MINUTES } from "@/core/model/stop";
import type { DayOrder } from "@/core/model/stop-order";
import { withStopOrders } from "@/core/model/stop-order";
import { computeDay } from "@/core/time/compute-day";
import type { LegTarget } from "@/core/time/day-points";
import { legPoints, modeArrivingAt, pointPlace } from "@/core/time/day-points";
import { legsWithNewEnds } from "@/core/time/relaid-legs";
import type { PlannedDay, PlannedLeg } from "../compute-trip";
import { directionsUrl } from "../directions-url";

/** A place put on the end of a day, drawn as its stop before the server has looked it up. */
export interface AddedStop {
  readonly kind: "added";
  readonly dayId: DayId;
  readonly stop: Stop;
  /**
   * Whether it is known where the place is. It is for one added from its
   * sheet, which was looked up to be opened, and not for one added from a row
   * of the search, which finds names and addresses and not positions.
   */
  readonly placed: boolean;
}

/** Days whose stops have been put in other orders. */
export interface ArrangedStops {
  readonly kind: "arranged";
  readonly orders: readonly DayOrder[];
}

/** A stop taken off its day. */
export interface RemovedStop {
  readonly kind: "removed";
  readonly stopId: StopId;
}

/** An end taken off a day, which then starts at its first stop, or finishes at its last. */
export interface RemovedEnd {
  readonly kind: "end-removed";
  readonly dayId: DayId;
  readonly which: "start" | "end";
}

/** How long a stop is to last, in whole minutes. */
export interface ChosenStay {
  readonly kind: "stay";
  readonly stopId: StopId;
  readonly stayMinutes: number;
}

/** How one leg of a day is to be travelled. */
export interface ChosenWay {
  readonly kind: "way";
  readonly dayId: DayId;
  /** The stop the leg arrives at, or null for the leg out to where the day ends. */
  readonly stopId: StopId | null;
  readonly mode: TravelMode;
}

/** When a day is to leave, in minutes from local midnight. */
export interface ChosenStart {
  readonly kind: "leaves";
  readonly dayId: DayId;
  readonly startAtMinutes: number;
}

/** What a stop's note says, or null for none. */
export interface WrittenNote {
  readonly kind: "note";
  readonly stopId: StopId;
  readonly note: string | null;
}

/** A change to the trip that is shown before it is saved. */
export type UnsavedChange =
  | AddedStop
  | ArrangedStops
  | RemovedStop
  | RemovedEnd
  | ChosenStay
  | ChosenWay
  | ChosenStart
  | WrittenNote;

/** What on a day nobody has worked out yet, because a change to it is still being saved. */
export interface Waiting {
  /** The legs, by their place in the day's travel order, whose way and time are not known. */
  readonly legs: ReadonlySet<number>;
  /**
   * The legs set out on at another moment than they were answered for, or at
   * one nobody knows yet. A walk or a drive takes as long as it did whenever it
   * is made, but public transport runs to a timetable: what it took is the last
   * answer known, and it is being asked about again.
   */
  readonly retimed: ReadonlySet<number>;
  /**
   * The stops whose times turn on one of those. Each is drawn with the times
   * it last had on this day, or with none if it was not on it.
   */
  readonly stops: ReadonlySet<StopId>;
  /** Whether when the day is over turns on one of them too. */
  readonly end: boolean;
  /** The stops whose place has not been looked up, which have nowhere to be on the map. */
  readonly unplaced: ReadonlySet<StopId>;
}

/**
 * A day as it is on the screen: as the server last drew it, or with changes
 * made to it since that are still being saved, and then with what it is
 * waiting to be told.
 */
export interface ShownDay extends PlannedDay {
  readonly waiting?: Waiting;
}

/** A place as it is chosen: what it is called, and where it is if that has been looked up. */
export interface ChosenPlace {
  readonly providerPlaceId: string;
  readonly name: string;
  readonly address: string | null;
  readonly position: LatLng | null;
}

/** A leg nobody has answered, which is how the engine is told to time nothing past it. */
const NOT_ANSWERED: LegResolution = { status: "unresolved", reason: "not-requested" };

/** Somewhere for a place to be until it is looked up, on a trip with nowhere on it at all. */
const NOWHERE: LatLng = { lat: 0, lng: 0 };

/**
 * A place just chosen, as the stop it will be: last on its day, for as long as
 * the server gives a new stop, known by the name it will be stored under.
 *
 * A place with no position yet is lent one the day already goes to, since a
 * stop has to be somewhere, and is marked as not placed, so nothing is drawn
 * or measured from it. It has its own the moment it has been looked up.
 */
export function addedStop(stopId: StopId, day: DayPlan, place: ChosenPlace): AddedStop {
  const nearby =
    day.stops[day.stops.length - 1]?.place.position ??
    day.start?.place.position ??
    day.city?.position ??
    NOWHERE;
  return {
    kind: "added",
    dayId: day.id,
    placed: place.position !== null,
    stop: {
      id: stopId,
      place: {
        id: place.providerPlaceId,
        providerPlaceId: place.providerPlaceId,
        name: place.name,
        address: place.address,
        position: place.position ?? nearby,
        openingHours: null,
      },
      stayMinutes: DEFAULT_STAY_MINUTES,
      travelMode: "walk",
      note: null,
    },
  };
}

/** Something with one thing about it set, and the very same thing if that is how it is already. */
function having<Thing, Key extends keyof Thing>(thing: Thing, key: Key, value: Thing[Key]): Thing {
  return thing[key] === value ? thing : { ...thing, [key]: value };
}

/** A day with one of its stops changed, or taken off it for null. The same day if the stop is not on it. */
function withStop(
  day: DayPlan,
  stopId: StopId,
  change: (stop: Stop) => Stop | null,
): DayPlan {
  const at = day.stops.findIndex((stop) => stop.id === stopId);
  const was = day.stops[at];
  const now = was === undefined ? was : change(was);
  if (now === was) {
    return day;
  }
  const changed = now === null || now === undefined ? [] : [now];
  return { ...day, stops: [...day.stops.slice(0, at), ...changed, ...day.stops.slice(at + 1)] };
}

/**
 * The days with one change made to them. Each day it comes to nothing on is the
 * same day, which is every one of them once the trip has caught up with it.
 */
function withChange(days: readonly DayPlan[], change: UnsavedChange): readonly DayPlan[] {
  switch (change.kind) {
    case "arranged":
      return withStopOrders(days, change.orders);
    case "added":
      return days.some((day) => day.stops.some((stop) => stop.id === change.stop.id))
        ? days
        : days.map((day) =>
            day.id === change.dayId ? { ...day, stops: [...day.stops, change.stop] } : day,
          );
    case "removed":
      return days.map((day) => withStop(day, change.stopId, () => null));
    case "stay":
      return days.map((day) =>
        withStop(day, change.stopId, (stop) => having(stop, "stayMinutes", change.stayMinutes)),
      );
    case "way":
      return days.map((day) =>
        day.id !== change.dayId
          ? day
          : change.stopId === null
            ? having(day, "endTravelMode", change.mode)
            : withStop(day, change.stopId, (stop) => having(stop, "travelMode", change.mode)),
      );
    case "leaves":
      return days.map((day) =>
        day.id === change.dayId ? having(day, "startAtMinutes", change.startAtMinutes) : day,
      );
    case "end-removed":
      return days.map((day) => (day.id === change.dayId ? having(day, change.which, null) : day));
    case "note":
      return days.map((day) =>
        withStop(day, change.stopId, (stop) => having(stop, "note", change.note)),
      );
  }
}

/** The stop a leg arrives at, or null for the leg out to where the day ends. */
type Arrival = StopId | null;

function arrivesAt(target: LegTarget): Arrival {
  return target.kind === "stop" ? target.stopId : null;
}

function targetOf(arrival: Arrival): LegTarget {
  return arrival === null ? { kind: "day-end" } : { kind: "stop", stopId: arrival };
}

/** A day with the changes made to it so far, and the legs those have put in doubt. */
interface Changed {
  readonly plan: DayPlan;
  /** By what each arrives at: the legs some change gave different ends to. */
  readonly relaid: ReadonlySet<Arrival>;
}

/**
 * The days with one more change made to them.
 *
 * Each change is saved on its own, and the server times the legs it gives new
 * ends to from how the change before it left the day. So a leg is in doubt once
 * any of them has touched it, and stays so even if a later one puts back the
 * two places it joined to begin with: it will have been worked out again by
 * then, and may come back with another way. Judged only by how the days first
 * stood, such a leg was shown as settled, and went back to being worked out as
 * the first change's page arrived.
 */
function afterChange(days: readonly Changed[], change: UnsavedChange): readonly Changed[] {
  const plans = days.map((day) => day.plan);
  const changed = withChange(plans, change);
  return days.map((day, at) => {
    const plan = changed[at];
    return plan === undefined || plan === day.plan
      ? day
      : {
          plan,
          relaid: new Set([
            ...day.relaid,
            ...legsWithNewEnds(day.plan, plan).map((leg) => leg.target),
          ]),
        };
  });
}

/** Whether the changes have come to nothing on a day: everything on it as it was drawn, and no leg in doubt. */
function asDrawn({ plan: drawn }: PlannedDay, { plan, relaid }: Changed): boolean {
  return (
    relaid.size === 0 &&
    plan.start === drawn.start &&
    plan.end === drawn.end &&
    plan.startAtMinutes === drawn.startAtMinutes &&
    plan.endTravelMode === drawn.endTravelMode &&
    plan.stops.length === drawn.stops.length &&
    plan.stops.every((stop, at) => stop === drawn.stops[at])
  );
}

/**
 * What the provider answered for one way of travelling a leg, as the engine is
 * given it. Every way was asked about when the leg was, so that they could be
 * chosen between, and one only now chosen has its answer already.
 */
function answerOf({ options }: PlannedLeg, mode: TravelMode): LegResolution {
  const option = options.find((one) => one.mode === mode);
  if (option === undefined || option.durationMinutes === null || option.distanceMeters === null) {
    return NOT_ANSWERED;
  }
  return {
    status: "resolved",
    estimate: {
      mode: option.mode,
      durationMinutes: option.durationMinutes,
      distanceMeters: option.distanceMeters,
      source: option.rough ? "haversine" : "google-routes",
      path: option.path,
      rides: option.rides,
    },
  };
}

/**
 * A changed day, worked out as far as what is already known about it goes.
 *
 * A leg that still joins the two places it joined has been answered, so the
 * engine is run over the day with those answers, the same engine the server
 * runs, and every time before the first leg nobody has answered is exact and
 * final: a stop added to an empty day, or dragged to the top of one, has its
 * times at once, and so has a whole day walked and driven when it is set to
 * leave an hour later. Past that leg nothing is certain. A stop there keeps the
 * times it last had, and the conflicts found with them, until the server has
 * answered, which is what this product shows while times are worked out.
 *
 * Public transport is timed for the moment the day sets out on it. One whose
 * moment moves with the change is asked about again, so what it took before
 * times the stops after it for now, and they wait with the rest.
 */
function workedOutSoFar(
  was: PlannedDay,
  { plan, relaid }: Changed,
  unplaced: ReadonlySet<StopId>,
): ShownDay {
  const answered = new Map(
    was.legs.map((leg, index) => [
      arrivesAt(leg.target),
      { leg, setOut: was.computed.legs[index]?.departure ?? null },
    ]),
  );
  const travelled = legPoints(plan).map(({ from, to }) => {
    const arrival = to.kind === "stop" ? to.stop.id : null;
    return {
      from: pointPlace(from),
      to: pointPlace(to),
      arrival,
      mode: modeArrivingAt(to, plan),
      /** The leg as it was last drawn, or undefined for one nobody has answered. */
      last: relaid.has(arrival) ? undefined : answered.get(arrival),
    };
  });
  const computed = computeDay({
    day: plan,
    legs: travelled.map(({ last, mode }) =>
      last === undefined ? NOT_ANSWERED : answerOf(last.leg, mode),
    ),
  });

  const shownLegs: PlannedLeg[] = [];
  const legs = new Set<number>();
  const retimed = new Set<number>();
  const stops = new Set<StopId>();
  let certain = true;
  for (const [index, { from, to, arrival, mode, last }] of travelled.entries()) {
    if (last === undefined) {
      legs.add(index);
      certain = false;
      shownLegs.push({ target: targetOf(arrival), chosen: mode, options: [], directions: null });
    } else {
      const setsOut = computed.legs[index]?.departure ?? (certain ? null : last.setOut);
      const moved = setsOut?.epochMinutes !== last.setOut?.epochMinutes;
      if (moved || !certain) {
        retimed.add(index);
        certain &&= mode !== "transit";
      }
      shownLegs.push(
        moved || mode !== last.leg.chosen
          ? {
              ...last.leg,
              chosen: mode,
              // To Google Maps as it is travelled now, rather than as it was.
              directions: directionsUrl(
                from,
                to,
                mode,
                setsOut === null
                  ? null
                  : { epochMinutes: setsOut.epochMinutes, timeZone: plan.timeZone },
              ),
            }
          : last.leg,
      );
    }
    if (!certain && arrival !== null) {
      stops.add(arrival);
    }
  }

  const before = new Map(was.computed.stops.map((stop) => [stop.stopId, stop]));
  const asItWas = new Set<StopId>();
  const shownStops = computed.stops.map((stop) => {
    const last = before.get(stop.stopId);
    if (stop.arrival !== null || last === undefined || !stops.has(stop.stopId)) {
      return stop;
    }
    asItWas.add(stop.stopId);
    return { ...stop, arrival: last.arrival, departure: last.departure };
  });

  return {
    plan,
    computed: {
      ...computed,
      stops: shownStops,
      ends: computed.ends ?? (certain ? null : was.computed.ends),
      conflicts: [
        // A leg being worked out is not one nobody could work out.
        ...computed.conflicts.filter(
          (conflict) => conflict.kind !== "unresolved-leg" || !legs.has(conflict.legIndex),
        ),
        ...was.computed.conflicts.filter(
          (conflict) => "stopId" in conflict && asItWas.has(conflict.stopId),
        ),
      ],
    },
    legs: shownLegs,
    waiting: {
      legs,
      retimed,
      stops,
      end: !certain,
      unplaced: new Set(plan.stops.flatMap((stop) => (unplaced.has(stop.id) ? [stop.id] : []))),
    },
  };
}

/**
 * The trip's days with every change made to them since the server last drew
 * them, oldest first, so a change is on the screen as it is made rather than
 * once it has been saved.
 *
 * A change is said as what it comes to, a stop on a day, a day in an order, a
 * stay of two hours, so one the server's days already carry changes nothing:
 * the page drawn from it can arrive before or after the change is let go of,
 * and what is on the screen is the same. A day nothing has changed on is the
 * very day the server drew, and with none changed the list is, so nothing is
 * drawn again for it.
 */
export function shownDays(
  days: readonly PlannedDay[],
  changes: readonly UnsavedChange[],
): readonly ShownDay[] {
  const changed = changes.reduce<readonly Changed[]>(
    afterChange,
    days.map((day) => ({ plan: day.plan, relaid: new Set() })),
  );
  const held = new Set(days.flatMap((day) => day.plan.stops.map((stop) => stop.id)));
  const unplaced = new Set(
    changes.flatMap((change) =>
      change.kind === "added" && !change.placed && !held.has(change.stop.id)
        ? [change.stop.id]
        : [],
    ),
  );
  const shown = days.map((day, at) => {
    const now = changed[at];
    return now === undefined || asDrawn(day, now) ? day : workedOutSoFar(day, now, unplaced);
  });
  return shown.every((day, at) => day === days[at]) ? days : shown;
}

/** The stops on a day that have somewhere to be on the map. */
export function placedStops({ plan, waiting }: ShownDay): readonly Stop[] {
  return waiting === undefined || waiting.unplaced.size === 0
    ? plan.stops
    : plan.stops.filter((stop) => !waiting.unplaced.has(stop.id));
}

/** The road each leg of a day takes, in travel order, or null for one whose shape nobody knows. */
export function roadsOf({ legs }: PlannedDay): readonly (readonly LatLng[] | null)[] {
  return legs.map((leg) => leg.options.find((option) => option.mode === leg.chosen)?.path ?? null);
}

function sameRoad(one: readonly LatLng[] | null, other: readonly LatLng[] | null): boolean {
  return (
    one === other ||
    (one !== null &&
      one.length === other?.length &&
      one.every(({ lat, lng }, at) => lat === other[at]?.lat && lng === other[at]?.lng))
  );
}

/**
 * Whether two drawings of a day are one and the same on the map: the same
 * places with the same numbers, joined in the same ways by the same roads. A
 * longer stay moves every time after it and nothing on the map, which is then
 * left as it is rather than drawn again and framed again for nothing.
 */
export function sameOnTheMap(one: ShownDay, other: ShownDay): boolean {
  const marksOf = ({ plan, waiting }: ShownDay): string =>
    JSON.stringify([
      plan.id,
      plan.city?.position,
      [plan.start, plan.end].map((end) => [end?.place.id, end?.place.name, end?.place.position]),
      plan.stops.map(({ id, place, travelMode }) => [id, place.name, place.position, travelMode]),
      plan.endTravelMode,
      [...(waiting?.legs ?? [])],
      [...(waiting?.unplaced ?? [])],
    ]);
  const roads = roadsOf(other);
  return (
    marksOf(one) === marksOf(other) &&
    roadsOf(one).every((road, at) => sameRoad(road, roads[at] ?? null))
  );
}

/**
 * Whether two drawings of a day have the same places on the map, whatever
 * order the day goes to them in.
 */
export function samePlaces(one: ShownDay, other: ShownDay): boolean {
  const placesOf = (day: ShownDay): string =>
    [
      `${day.plan.start?.place.id ?? ""} ${day.plan.end?.place.id ?? ""}`,
      ...placedStops(day)
        .map((stop) => stop.id)
        .sort(),
    ].join("\n");
  return placesOf(one) === placesOf(other);
}
