import type { DayPlan } from "../model/day";
import type { Place } from "../model/place";

/**
 * What each leg of a day arrives at, and the place it comes from. Keyed by the
 * row that owns the leg's mode: a stop by its id, and the leg out to where the
 * day ends by null, which is how storage addresses it too.
 */
type Origins = ReadonlyMap<string | null, Place | null>;

function originsOf(day: DayPlan): Origins {
  const origins = new Map<string | null, Place | null>();
  let previous: Place | null = day.start === null ? null : day.start.place;

  for (const stop of day.stops) {
    origins.set(stop.id, previous);
    previous = stop.place;
  }
  if (day.end !== null) {
    origins.set(null, previous);
  }
  return origins;
}

/** A leg the day's new order has given different ends to. */
export interface RelaidLeg {
  /** The stop the leg arrives at, or null for the leg out to where the day ends. */
  readonly target: string | null;
  readonly from: Place;
  readonly to: Place;
}

/**
 * The legs that now run between different places than they did.
 *
 * A leg whose two ends are the places it already had is not in the list, so a
 * mode chosen deliberately survives a change elsewhere in the day. A leg with
 * nothing before it is not either: the first stop of a day with no start point
 * has nothing travelling to it.
 *
 * Asked in two places about the same change, which is why it is here. The
 * planner shows a change before it is saved, and these are the legs it says it
 * is still working out; the server saving it gives each of these the quickest
 * way, and these only.
 */
export function legsWithNewEnds(before: DayPlan, after: DayPlan): readonly RelaidLeg[] {
  const was = originsOf(before);
  const now = originsOf(after);
  const arrivals = new Map(after.stops.map((stop) => [stop.id, stop.place]));

  const relaid: RelaidLeg[] = [];
  for (const [target, from] of now) {
    const previous = was.get(target) ?? null;
    if (from === null || previous?.id === from.id) {
      continue;
    }
    const to = target === null ? after.end?.place : arrivals.get(target);
    if (to !== undefined) {
      relaid.push({ target, from, to });
    }
  }
  return relaid;
}
