import { cityKey, colorsAfterMove } from "@/core/model/city-colors";
import type { DayCity, DayEndpoint, DayId, DayPlan, IsoDate } from "@/core/model/day";
import { DEFAULT_START_AT_MINUTES } from "@/core/model/day";
import { cityRun, sameCity } from "@/core/model/day-city";
import type { LegResolution, TravelMode } from "@/core/model/leg";
import type { LatLng, Place } from "@/core/model/place";
import type { Stop, StopId } from "@/core/model/stop";
import { DEFAULT_STAY_MINUTES } from "@/core/model/stop";
import type { DayOrder } from "@/core/model/stop-order";
import { withStopOrders } from "@/core/model/stop-order";
import { computeDay } from "@/core/time/compute-day";
import type { LegTarget } from "@/core/time/day-points";
import { legPoints, modeArrivingAt, pointPlace } from "@/core/time/day-points";
import { legsWithNewEnds } from "@/core/time/relaid-legs";
import { addDays, daysBetween } from "@/core/time/zoned";
import type { PlannedDay, PlannedLeg } from "../compute-trip";
import { directionsUrl } from "../directions-url";

/** Either end of a day. */
export type DayEnd = "start" | "end";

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
  readonly which: DayEnd;
}

/**
 * A place made one end of a day, drawn before the server has looked it up.
 * Where a day ends is offered to the next day as its start, which takes it if
 * it has no start of its own, as the server does.
 */
export interface SetEnd {
  readonly kind: "end-set";
  readonly dayId: DayId;
  readonly which: DayEnd;
  readonly place: Place;
  /**
   * Whether it is known where the place is. It is for one chosen from its
   * sheet, which was looked up to be opened, and for one the trip already
   * goes to, and not for one chosen from a row of a search.
   */
  readonly placed: boolean;
}

/** One more day on the end of the trip, known by the name the planner gave it. */
export interface AddedDay {
  readonly kind: "day-added";
  readonly dayId: DayId;
}

/** What the trip is called. */
export interface NamedTrip {
  readonly kind: "named";
  readonly title: string;
}

/** A city as it is chosen: what it is called, and where it is, lent until it has been looked up. */
export interface ChosenCity {
  readonly providerPlaceId: string;
  readonly name: string;
  readonly position: LatLng;
}

/**
 * A day moved to another city, and with it the days straight after it that
 * were in the same city with nothing planned on them yet, as the server moves
 * them. Drawn before the server has looked the city up.
 */
export interface CitySet {
  readonly kind: "city-set";
  readonly dayId: DayId;
  readonly city: ChosenCity;
  /**
   * Whether it is known where the city is: it is for one the trip already
   * goes to, and not for one chosen from the city search, which finds names.
   */
  readonly placed: boolean;
}

/**
 * The trip's first day and its last. Every day keeps its place in the trip
 * and takes the date of that place; days are added at the end, known by the
 * names the planner gave them, or taken off it with the stops on them that
 * whoever chose the dates was told go with them.
 */
export interface TripDates {
  readonly kind: "dates";
  readonly startDate: IsoDate;
  readonly endDate: IsoDate;
  /** What the days added at the end are to be known by, in order. */
  readonly addedDayIds: readonly DayId[];
  /**
   * The stops on the days these dates take off, as they were when the dates
   * were chosen and the calendar said what goes. A stop put on one of those
   * days since, somewhere else, is not one of them, and the dates are not
   * made with it there.
   */
  readonly stopsTakenOff: readonly StopId[];
}

/**
 * New dates for the trip, the last on or after the first, made on the days as
 * they are on the screen when they are chosen: a name for each day they add at
 * the end, from `named`, and every stop on the days they take off, which the
 * calendar has said go with them.
 */
export function newDates(
  days: readonly ShownDay[],
  startDate: IsoDate,
  endDate: IsoDate,
  named: () => DayId,
): TripDates {
  const count = daysBetween(startDate, endDate) + 1;
  return {
    kind: "dates",
    startDate,
    endDate,
    addedDayIds: Array.from({ length: Math.max(0, count - days.length) }, () => named()),
    stopsTakenOff: days.slice(count).flatMap((day) => day.plan.stops.map((stop) => stop.id)),
  };
}

/**
 * A day started over, as a new day starts: no stops and no ends on it, and
 * leaving at 09:00, in the city it is in and at its place in the trip.
 */
export interface ResetDay {
  readonly kind: "day-reset";
  readonly dayId: DayId;
  /**
   * The stops on the day as the question asked first said they come off. A
   * stop put on the day since, somewhere else, keeps it as it is: the server
   * turns the reset away, and it is not shown meanwhile.
   */
  readonly stopsTakenOff: readonly StopId[];
}

/**
 * A day taken off the trip with everything on it. The trip keeps its first
 * date, and every day after it moves up a place, onto the date before.
 */
export interface DeletedDay {
  readonly kind: "day-deleted";
  readonly dayId: DayId;
  /** The stops on the day as the question said they go with it, held to as a reset holds to its own. */
  readonly stopsTakenOff: readonly StopId[];
}

/**
 * Two days that change places, each with everything on it: each takes the
 * other's place in the trip, and with it the date of that place. With where
 * the two stood when they were swapped, as the server is told, so a swap the
 * days carry already, sent twice or caught up with, is not swapped back.
 */
export interface SwappedDays {
  readonly kind: "swapped";
  readonly dayId: DayId;
  readonly withDayId: DayId;
  readonly from: { readonly day: number; readonly withDay: number };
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
  | SetEnd
  | ChosenStay
  | ChosenWay
  | ChosenStart
  | WrittenNote
  | AddedDay
  | NamedTrip
  | CitySet
  | TripDates
  | ResetDay
  | DeletedDay
  | SwappedDays;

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
  /** The same for the day's ends. */
  readonly unplacedEnds: ReadonlySet<DayEnd>;
  /** Whether the day's city has not been looked up, so the map and a search near it wait for it. */
  readonly cityUnplaced: boolean;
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
 * A place just chosen, as the trip will hold it: known by its provider's id
 * until it is stored, and somewhere the day already goes until it has been
 * looked up, since a place has to be somewhere. Whoever holds it marks it as
 * not placed, so nothing is drawn or measured from it.
 */
function chosen(place: ChosenPlace, day: DayPlan): Place {
  const nearby =
    day.stops[day.stops.length - 1]?.place.position ??
    day.start?.place.position ??
    day.city?.position ??
    NOWHERE;
  return {
    id: place.providerPlaceId,
    providerPlaceId: place.providerPlaceId,
    name: place.name,
    address: place.address,
    position: place.position ?? nearby,
    openingHours: null,
  };
}

/**
 * A place just chosen, as the stop it will be: last on its day, for as long as
 * the server gives a new stop, known by the name it will be stored under.
 *
 * A place with no position yet is lent one the day already goes to, and is
 * marked as not placed. It has its own the moment it has been looked up.
 */
export function addedStop(stopId: StopId, day: DayPlan, place: ChosenPlace): AddedStop {
  return {
    kind: "added",
    dayId: day.id,
    placed: place.position !== null,
    stop: {
      id: stopId,
      place: chosen(place, day),
      stayMinutes: DEFAULT_STAY_MINUTES,
      travelMode: "walk",
      note: null,
    },
  };
}

/**
 * The trip's own copy of a place, where the days on the screen go to it and
 * know where it is: the copy the server makes an end of, without asking the
 * provider again.
 */
function placeOnTheTrip(days: readonly ShownDay[], providerPlaceId: string): Place | null {
  for (const day of days) {
    const stop = placedStops(day).find((one) => one.place.providerPlaceId === providerPlaceId);
    if (stop !== undefined) {
      return stop.place;
    }
    for (const which of ENDS) {
      const end = placedEnd(day, which);
      if (end?.place.providerPlaceId === providerPlaceId) {
        return end.place;
      }
    }
  }
  return null;
}

/**
 * A place just chosen for one end of a day, as the end it will be. A place the
 * trip already goes to is the trip's own, as it is to the server, and is where
 * it is; another is lent a position until it has been looked up, as a stop
 * added from a search is.
 */
export function setEnd(
  days: readonly ShownDay[],
  day: DayPlan,
  which: DayEnd,
  place: ChosenPlace,
): SetEnd {
  const own = placeOnTheTrip(days, place.providerPlaceId);
  return own === null
    ? { kind: "end-set", dayId: day.id, which, place: chosen(place, day), placed: place.position !== null }
    : { kind: "end-set", dayId: day.id, which, place: own, placed: true };
}

/**
 * Whether an end of a day stands at a place already: the same place, as the
 * provider knows it, so a place chosen again, or a change the server has made
 * by the time its page comes, comes to nothing.
 */
export function endsAt(end: DayEndpoint | null, place: Place): boolean {
  return (
    end !== null &&
    place.providerPlaceId !== null &&
    end.place.providerPlaceId === place.providerPlaceId
  );
}

/** What the trip is called on the screen: the last name given to it that is still being saved, or its own. */
export function shownTitle(title: string, changes: readonly UnsavedChange[]): string {
  return changes.reduce((named, change) => (change.kind === "named" ? change.title : named), title);
}

/**
 * A day moved to a city just chosen. A city the trip already goes to is where
 * the trip has it; another is lent where the day is now, so the map stays
 * where it is until the city has been looked up rather than going somewhere
 * it is not, and is marked as not placed.
 */
export function movedToCity(
  days: readonly ShownDay[],
  day: DayPlan,
  city: Omit<ChosenCity, "position">,
): CitySet {
  const known = days.find(
    (one) => one.plan.city !== null && sameCity(one.plan.city, city) && one.waiting?.cityUnplaced !== true,
  )?.plan.city;
  if (known !== undefined && known !== null) {
    return {
      kind: "city-set",
      dayId: day.id,
      city: { providerPlaceId: city.providerPlaceId, name: city.name, position: known.position },
      placed: true,
    };
  }
  const here = day.city?.position ?? NOWHERE;
  return {
    kind: "city-set",
    dayId: day.id,
    // Its own copy, so it is not taken for the position of a day still in the city it was in.
    city: { providerPlaceId: city.providerPlaceId, name: city.name, position: { ...here } },
    placed: false,
  };
}

/** Both ends of a day, the start first. */
const ENDS: readonly DayEnd[] = ["start", "end"];

/**
 * A day put on the end of the trip, as the server puts one: empty, the day
 * after the last, leaving at 09:00 and in the city the last day is in, which
 * is where a trip made longer most often stays.
 */
function dayAfter(last: DayPlan, dayId: DayId): DayPlan {
  return {
    id: dayId,
    date: addDays(last.date, 1),
    timeZone: last.timeZone,
    label: null,
    start: null,
    end: null,
    startAtMinutes: DEFAULT_START_AT_MINUTES,
    stops: [],
    endTravelMode: "walk",
    city: last.city,
  };
}

/**
 * A day started over, as the server starts one over: every stop off, both ends
 * off, the way out to where it ended back to a walk, and leaving at 09:00. The
 * very same day if it is as a new day starts already.
 */
function startedOver(day: DayPlan): DayPlan {
  return day.stops.length === 0 &&
    day.start === null &&
    day.end === null &&
    day.startAtMinutes === DEFAULT_START_AT_MINUTES &&
    day.endTravelMode === "walk"
    ? day
    : {
        ...day,
        stops: [],
        start: null,
        end: null,
        startAtMinutes: DEFAULT_START_AT_MINUTES,
        endTravelMode: "walk",
      };
}

/** Whether every stop on a day is one of those whoever started it over or deleted it was told about. */
function onlyTold(day: DayPlan, stopsTakenOff: readonly StopId[]): boolean {
  const told = new Set(stopsTakenOff);
  return day.stops.every((stop) => told.has(stop.id));
}

/** A day with nothing on it to travel, which is timed without anyone being asked. */
function untravelled(plan: DayPlan): PlannedDay {
  return { plan, computed: computeDay({ day: plan, legs: [] }), legs: [] };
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
    case "end-set": {
      const at = days.findIndex((day) => day.id === change.dayId);
      const day = days[at];
      if (day === undefined || endsAt(day[change.which], change.place)) {
        return days;
      }
      const end: DayEndpoint = { place: change.place };
      const next = change.which === "end" ? days[at + 1] : undefined;
      return days.map((one) =>
        one === day
          ? having(day, change.which, end)
          : // Offered to the next day as its start, if it has none of its own.
            one === next && one.start === null
            ? having(one, "start", end)
            : one,
      );
    }
    case "note":
      return days.map((day) =>
        withStop(day, change.stopId, (stop) => having(stop, "note", change.note)),
      );
    case "day-added": {
      const last = days[days.length - 1];
      return last === undefined || days.some((day) => day.id === change.dayId)
        ? days
        : [...days, dayAfter(last, change.dayId)];
    }
    case "named":
      return days;
    case "city-set": {
      const day = days.find((one) => one.id === change.dayId);
      if (day === undefined || sameCity(day.city, change.city)) {
        return days;
      }
      const moving = new Set(cityRun(days, change.dayId));
      const colors = colorsAfterMove(days, change.dayId, change.city);
      // One city for every day that moves, so its lent position is the
      // change's own and can be told apart from any other city's.
      const city: DayCity = { ...change.city, color: colors[cityKey(change.city)] ?? 0 };
      return days.map((one) => (moving.has(one.id) ? { ...one, city } : one));
    }
    case "dates": {
      const count = daysBetween(change.startDate, change.endDate) + 1;
      const last = days[days.length - 1];
      // A stop put on a day these dates take off since they were chosen, and
      // so not said to go with it, keeps the day: the server turns the dates
      // away, and they are not shown meanwhile.
      const told = new Set(change.stopsTakenOff);
      if (
        last === undefined ||
        count < 1 ||
        days.slice(count).some((day) => day.stops.some((stop) => !told.has(stop.id)))
      ) {
        return days;
      }
      const kept = days
        .slice(0, count)
        .map((day, at) => having(day, "date", addDays(change.startDate, at)));
      const added = Array.from({ length: Math.max(0, count - days.length) }, (_unused, at) => {
        const position = days.length + at;
        const dayId = change.addedDayIds[at] ?? `${change.startDate}+${String(position)}`;
        return having(dayAfter(last, dayId), "date", addDays(change.startDate, position));
      });
      return [...kept, ...added];
    }
    case "day-reset":
      return days.map((day) =>
        day.id === change.dayId && onlyTold(day, change.stopsTakenOff) ? startedOver(day) : day,
      );
    case "day-deleted": {
      const first = days[0];
      const day = days.find((one) => one.id === change.dayId);
      // A trip keeps at least one day, so its only day is never taken off,
      // and a day planned on since stays: the server turns either away, and
      // it is not shown meanwhile.
      if (
        first === undefined ||
        days.length < 2 ||
        day === undefined ||
        !onlyTold(day, change.stopsTakenOff)
      ) {
        return days;
      }
      return days
        .filter((day) => day.id !== change.dayId)
        .map((day, at) => having(day, "date", addDays(first.date, at)));
    }
    case "swapped": {
      const first = days[0];
      const at = days.findIndex((day) => day.id === change.dayId);
      const other = days.findIndex((day) => day.id === change.withDayId);
      const one = days[at];
      const two = days[other];
      // Each where the other stood is the swap made already, as the server
      // tells it; anywhere else, they change places wherever they are now.
      if (
        first === undefined ||
        one === undefined ||
        two === undefined ||
        at === other ||
        (at === change.from.withDay && other === change.from.day)
      ) {
        return days;
      }
      return days
        .map((day, position) => (position === at ? two : position === other ? one : day))
        .map((day, position) => having(day, "date", addDays(first.date, position)));
    }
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

/** The ends and the cities on the screen that have a position lent until they are looked up. */
interface Lent {
  readonly places: ReadonlySet<Place>;
  readonly cities: ReadonlySet<LatLng>;
}

/** A day with the changes made to it so far, and the legs those have put in doubt. */
interface Changed {
  /** The day as the server drew it, or for a day added since, as it was added. */
  readonly was: PlannedDay;
  readonly plan: DayPlan;
  /** By what each arrives at: the legs some change gave different ends to. */
  readonly relaid: ReadonlySet<Arrival>;
}

/**
 * The legs a change has given different ends to. A leg is found by where it
 * comes from, so the leg out to where the day ends is added when that place is
 * another: it comes from the same last stop, and goes somewhere else.
 */
function relaidBy(before: DayPlan, after: DayPlan): readonly Arrival[] {
  const fromElsewhere = legsWithNewEnds(before, after).map((leg) => leg.target);
  const endMoved = after.end !== null && after.end.place.id !== before.end?.place.id;
  return endMoved ? [...fromElsewhere, null] : fromElsewhere;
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
  if (changed === plans) {
    return days;
  }
  // By the day, not its place: a day taken off moves every day after it up a place.
  const byId = new Map(days.map((day) => [day.plan.id, day]));
  return changed.map((plan): Changed => {
    const day = byId.get(plan.id);
    if (day === undefined) {
      return { was: untravelled(plan), plan, relaid: new Set() };
    }
    return plan === day.plan
      ? day
      : { ...day, plan, relaid: new Set([...day.relaid, ...relaidBy(day.plan, plan)]) };
  });
}

/** Whether the changes have come to nothing on a day: everything on it as it was drawn, and no leg in doubt. */
function asDrawn({ was: { plan: drawn }, plan, relaid }: Changed): boolean {
  return (
    relaid.size === 0 &&
    plan.date === drawn.date &&
    plan.city === drawn.city &&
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
  { was, plan, relaid }: Changed,
  unplaced: ReadonlySet<StopId>,
  lent: Lent,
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
  /**
   * When the day ends keeps the time it last had while the way there is
   * worked out, as a stop does, but only where it ends at the place it did:
   * a day that ends somewhere it did not has no time there to keep, as a
   * stop that was not on the day has none.
   */
  const endsAsItWas = plan.end?.place.id === was.plan.end?.place.id ? was.computed.ends : null;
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
      ends: computed.ends ?? (certain ? null : endsAsItWas),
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
      unplacedEnds: new Set(
        ENDS.filter((which) => {
          const end = plan[which];
          return end !== null && lent.places.has(end.place);
        }),
      ),
      cityUnplaced: plan.city !== null && lent.cities.has(plan.city.position),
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
    days.map((day) => ({ was: day, plan: day.plan, relaid: new Set() })),
  );
  const held = new Set(days.flatMap((day) => day.plan.stops.map((stop) => stop.id)));
  const unplaced = new Set(
    changes.flatMap((change) =>
      change.kind === "added" && !change.placed && !held.has(change.stop.id)
        ? [change.stop.id]
        : [],
    ),
  );
  // An end or a city the server holds is its own, so only one still lent a
  // position is one of these.
  const lent: Lent = {
    places: new Set(
      changes.flatMap((change) =>
        change.kind === "end-set" && !change.placed ? [change.place] : [],
      ),
    ),
    cities: new Set(
      changes.flatMap((change) =>
        change.kind === "city-set" && !change.placed ? [change.city.position] : [],
      ),
    ),
  };
  /**
   * Whether a day has somewhere on it that has not been looked up: a day
   * added on the end can be in a city chosen a moment ago for the day before
   * it, without anything else on it having changed.
   */
  const lentOn = ({ city, start, end }: DayPlan): boolean =>
    (city !== null && lent.cities.has(city.position)) ||
    (start !== null && lent.places.has(start.place)) ||
    (end !== null && lent.places.has(end.place));
  const shown = changed.map((now) =>
    asDrawn(now) && !lentOn(now.plan) ? now.was : workedOutSoFar(now, unplaced, lent),
  );
  return shown.length === days.length && shown.every((day, at) => day === days[at])
    ? days
    : shown;
}

/** The stops on a day that have somewhere to be on the map. */
export function placedStops({ plan, waiting }: ShownDay): readonly Stop[] {
  return waiting === undefined || waiting.unplaced.size === 0
    ? plan.stops
    : plan.stops.filter((stop) => !waiting.unplaced.has(stop.id));
}

/** One end of a day, where it has somewhere to be on the map, or null. */
export function placedEnd({ plan, waiting }: ShownDay, which: DayEnd): DayEndpoint | null {
  return waiting?.unplacedEnds.has(which) === true ? null : plan[which];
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
      [...(waiting?.unplacedEnds ?? [])],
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
      ENDS.map((which) => placedEnd(day, which)?.place.id ?? "").join(" "),
      ...placedStops(day)
        .map((stop) => stop.id)
        .sort(),
    ].join("\n");
  return placesOf(one) === placesOf(other);
}
