import type { DayId, DayPlan } from "@/core/model/day";
import type { LegResolution } from "@/core/model/leg";
import type { LatLng } from "@/core/model/place";
import type { Stop, StopId } from "@/core/model/stop";
import { DEFAULT_STAY_MINUTES } from "@/core/model/stop";
import type { DayOrder } from "@/core/model/stop-order";
import { withStopOrders } from "@/core/model/stop-order";
import { computeDay } from "@/core/time/compute-day";
import type { LegTarget } from "@/core/time/day-points";
import { dayPoints, legTargets } from "@/core/time/day-points";
import { legsWithNewEnds } from "@/core/time/relaid-legs";
import type { PlannedDay, PlannedLeg } from "../compute-trip";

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

/** A change to the trip that is shown before it is saved. */
export type UnsavedChange = AddedStop | ArrangedStops;

/** What on a day nobody has worked out yet, because a change to it is still being saved. */
export interface Waiting {
  /** The legs, by their place in the day's travel order, whose way and time are not known. */
  readonly legs: ReadonlySet<number>;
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

/** The days with one change made to them. The same days once the trip has caught up with it. */
function withChange(days: readonly DayPlan[], change: UnsavedChange): readonly DayPlan[] {
  if (change.kind === "arranged") {
    return withStopOrders(days, change.orders);
  }
  if (days.some((day) => day.stops.some((stop) => stop.id === change.stop.id))) {
    return days;
  }
  return days.map((day) =>
    day.id === change.dayId ? { ...day, stops: [...day.stops, change.stop] } : day,
  );
}

/** The stop a leg arrives at, or null for the leg out to where the day ends. */
type Arrival = StopId | null;

function arrivesAt(target: LegTarget): Arrival {
  return target.kind === "stop" ? target.stopId : null;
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

/** Whether the changes have come to nothing on a day: the stops drawn on it, in the same order, and no leg in doubt. */
function asDrawn({ plan: { stops } }: PlannedDay, { plan, relaid }: Changed): boolean {
  return (
    relaid.size === 0 &&
    plan.stops.length === stops.length &&
    plan.stops.every((stop, at) => stop === stops[at])
  );
}

/** What the provider answered for the way a leg is travelled, as the engine is given it. */
function answerOf({ chosen, options }: PlannedLeg): LegResolution {
  const option = options.find((one) => one.mode === chosen);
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
 * times at once. Past that leg nothing is certain. A stop there keeps the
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
      { leg, setOutAt: was.computed.legs[index]?.departure?.epochMinutes },
    ]),
  );
  const targets = legTargets(plan);
  const kept = targets.map((target) => {
    const at = arrivesAt(target);
    return relaid.has(at) ? undefined : answered.get(at);
  });
  const computed = computeDay({
    day: plan,
    legs: kept.map((one) => (one === undefined ? NOT_ANSWERED : answerOf(one.leg))),
  });

  const legs = new Set(kept.flatMap((one, index) => (one === undefined ? [index] : [])));
  const askedAgain = (index: number): boolean => {
    const leg = computed.legs[index];
    return leg?.mode === "transit" && leg.departure?.epochMinutes !== kept[index]?.setOutAt;
  };

  const stops = new Set<StopId>();
  let certain = true;
  for (const [at, point] of dayPoints(plan).entries()) {
    // The leg arriving at a point is one behind it, and nothing arrives at the first.
    certain &&= !legs.has(at - 1) && !askedAgain(at - 1);
    if (!certain && point.kind === "stop") {
      stops.add(point.stop.id);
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
    legs: targets.map(
      (target, index) =>
        kept[index]?.leg ?? {
          target,
          chosen: computed.legs[index]?.mode ?? plan.endTravelMode,
          options: [],
          directions: null,
        },
    ),
    waiting: {
      legs,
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
 * A change is said as what it comes to, a stop on a day or a day in an order,
 * so one the server's days already carry changes nothing: the page drawn from
 * it can arrive before or after the change is let go of, and what is on the
 * screen is the same. A day nothing has changed on is the very day the server
 * drew, and with none changed the list is, so nothing is drawn again for it.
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
