import type { DayId } from "./day";
import type { StopId } from "./stop";

/** The stops a day is to hold, all of them, first to last. */
export interface DayOrder {
  readonly dayId: DayId;
  readonly stopIds: readonly StopId[];
}

/**
 * One stop taken to a place in a day's order, its own day's or another's. The
 * place is counted from the top of the day as it is without the stop, so the
 * last place of a day it joins is one further on than that day has stops.
 */
export interface StopMove {
  readonly stopId: StopId;
  readonly dayId: DayId;
  readonly toPosition: number;
}

/** As much of a day as its order is about. */
interface HoldsStops {
  readonly id: DayId;
  readonly stops: readonly { readonly id: StopId }[];
}

/**
 * The orders a move leaves its days in: the day the stop joins, and the day it
 * leaves when that is another. A place past either end of the day is the
 * nearest one in it. Nothing for a stop or a day that is not there.
 */
export function ordersAfterMove(
  days: readonly HoldsStops[],
  { stopId, dayId, toPosition }: StopMove,
): readonly DayOrder[] {
  const from = days.find((day) => day.stops.some((stop) => stop.id === stopId));
  const onto = days.find((day) => day.id === dayId);
  if (from === undefined || onto === undefined) {
    return [];
  }
  const others = (day: HoldsStops): readonly StopId[] =>
    day.stops.map((stop) => stop.id).filter((id) => id !== stopId);

  const beside = others(onto);
  const at = Math.max(0, Math.min(toPosition, beside.length));
  const joined = {
    dayId: onto.id,
    stopIds: [...beside.slice(0, at), stopId, ...beside.slice(at)],
  };
  return from === onto ? [joined] : [{ dayId: from.id, stopIds: others(from) }, joined];
}

/**
 * Some of a trip's days put in the orders given, stops going from one of those
 * days to another where the orders say so.
 *
 * Said as whole orders rather than as moves, so it comes to the same thing
 * however many times it is done and whatever else has happened to the days
 * since: a stop an order names that has gone is passed over, and a stop no
 * order names, one added from somewhere else say, stays on its day after the
 * ones that are. Nothing is ever lost from a day or put on it twice.
 *
 * A day left as it was is the same day, and with every day as it was the same
 * list, so what is drawn from them can tell that nothing changed.
 */
export function withStopOrders<Day extends HoldsStops>(
  days: readonly Day[],
  orders: readonly DayOrder[],
): readonly Day[] {
  const ordered = new Map(orders.map((order) => [order.dayId, order.stopIds]));
  const loose = new Map<StopId, Day["stops"][number]>();
  for (const day of days) {
    if (ordered.has(day.id)) {
      for (const stop of day.stops) {
        loose.set(stop.id, stop);
      }
    }
  }

  const taken = new Map<DayId, Day["stops"][number][]>();
  for (const [dayId, stopIds] of ordered) {
    const stops: Day["stops"][number][] = [];
    for (const stopId of stopIds) {
      const stop = loose.get(stopId);
      if (stop !== undefined && loose.delete(stopId)) {
        stops.push(stop);
      }
    }
    taken.set(dayId, stops);
  }

  let changed = false;
  const arranged = days.map((day) => {
    const named = taken.get(day.id);
    if (named === undefined) {
      return day;
    }
    const stops = [...named, ...day.stops.filter((stop) => loose.has(stop.id))];
    const same =
      stops.length === day.stops.length && stops.every((stop, at) => stop.id === day.stops[at]?.id);
    if (same) {
      return day;
    }
    changed = true;
    return { ...day, stops };
  });
  return changed ? arranged : days;
}
