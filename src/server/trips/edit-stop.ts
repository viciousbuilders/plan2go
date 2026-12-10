import type { DayPlan } from "@/core/model/day";
import type { DayOrder, StopMove } from "@/core/model/stop-order";
import { ordersAfterMove, withStopOrders } from "@/core/model/stop-order";
import type { Trip } from "@/core/model/trip";
import type { StopChanged, StopsArranged, TripRepository } from "../repositories/trip-repository";
import type { TravelFor } from "./leg-modes";
import { refreshLegModes } from "./leg-modes";

/**
 * The longest a stop may last: as long as the two fields that write it can
 * show, which is ninety nine hours and fifty nine minutes.
 *
 * Show, not type. Ninety nine of each can be typed and is more than this, but
 * it is a hundred hours and thirty nine minutes once it is added up, and a
 * hundred does not fit in a field two digits wide. A limit that cannot be
 * displayed is a limit that appears to have been ignored.
 *
 * There is no shorter limit worth defending. Half a day was the old one and it
 * was chosen when the stay was stepped a quarter hour at a time, where the top
 * was forty eight clicks away and nobody was going to ask for more. Typed, an
 * overnight stop is an ordinary thing to want, and a day that runs past
 * midnight already says so where it is read.
 *
 * A bound is still needed: this is what a crafted request is held to, and it
 * is the same number the fields are held to, so the two never disagree.
 */
export const MAX_STAY_MINUTES = 99 * 60 + 59;

/** Longer than this is a document, not a note to whoever you are travelling with. */
export const MAX_NOTE_LENGTH = 500;

export interface StopEdit {
  readonly slug: string;
  /** The hash of the key out of the edit link. No key, no write. */
  readonly editKeyHash: string;
  readonly stopId: string;
}

/**
 * How long a stop lasts, kept inside the range the buttons can reach. A value
 * from outside is clamped rather than refused, because the only thing that
 * could send one is a stale page, and the traveller's next click should work.
 */
function clampStay(minutes: number): number {
  return Math.max(0, Math.min(MAX_STAY_MINUTES, Math.round(minutes)));
}

/** A note that is only whitespace is not a note. It clears the field instead. */
function tidyNote(note: string | null): string | null {
  if (note === null) {
    return null;
  }
  const trimmed = note.trim().slice(0, MAX_NOTE_LENGTH);
  return trimmed === "" ? null : trimmed;
}

export function setStopStay(
  edit: StopEdit & { readonly stayMinutes: number },
  repository: TripRepository,
): Promise<StopChanged> {
  return repository.updateStop({
    slug: edit.slug,
    editKeyHash: edit.editKeyHash,
    stopId: edit.stopId,
    stayMinutes: clampStay(edit.stayMinutes),
  });
}

/**
 * Pins a stop to a time on the day's clock, or unpins it with null.
 *
 * Out of range is clamped rather than refused, on the same grounds as the stay:
 * the only thing that could send one is a stale page, and the traveller's next
 * click should work.
 */
export function setStopNote(
  edit: StopEdit & { readonly note: string | null },
  repository: TripRepository,
): Promise<StopChanged> {
  return repository.updateStop({
    slug: edit.slug,
    editKeyHash: edit.editKeyHash,
    stopId: edit.stopId,
    note: tidyNote(edit.note),
  });
}

/** The day a stop is on, or undefined when the trip or the stop is not there. */
async function dayHolding(
  slug: string,
  stopId: string,
  repository: TripRepository,
): Promise<DayPlan | undefined> {
  const trip = await repository.findBySlug(slug);
  return trip?.days.find((day) => day.stops.some((stop) => stop.id === stopId));
}

/**
 * Takes a stop off its day, and puts the fastest mode on the leg that closes
 * behind it. The stop that followed the one removed now travels from somewhere
 * else, and the way it used to get there was an answer to a different question.
 */
export async function removeStop(
  edit: StopEdit,
  repository: TripRepository,
  travelFor: TravelFor,
): Promise<StopChanged> {
  const before = await dayHolding(edit.slug, edit.stopId, repository);

  const removed = await repository.removeStop({
    slug: edit.slug,
    editKeyHash: edit.editKeyHash,
    stopId: edit.stopId,
  });
  if (removed.status === "refused" || before === undefined) {
    return removed;
  }

  await refreshLegModes(
    {
      slug: edit.slug,
      editKeyHash: edit.editKeyHash,
      before,
      after: {
        ...before,
        stops: before.stops.filter((stop) => stop.id !== edit.stopId),
      },
    },
    repository,
    travelFor,
  );
  return removed;
}

/** A change to the order of a trip's stops: each day it touches, with every stop it is to hold. */
export interface StopsEdit {
  readonly slug: string;
  /** The hash of the key out of the edit link. No key, no write. */
  readonly editKeyHash: string;
  readonly orders: readonly DayOrder[];
}

/**
 * Writes the orders, then puts the fastest mode on every leg they give
 * different ends to: on a day a stop left, the one that closes over where it
 * was, and where it landed, the one into it and the one out of it. Each day is
 * walked once, from how it stood to how it ends up, however many stops moved
 * on it, so several moved one after another are timed once between them and
 * not once each. A leg that still runs between the same two places keeps the
 * mode it had, which may have been chosen on purpose.
 */
async function arrange(
  trip: Trip | null,
  edit: StopsEdit,
  repository: TripRepository,
  travelFor: TravelFor,
): Promise<StopsArranged> {
  const arranged = await repository.arrangeStops(edit);
  if (arranged.status !== "changed" || trip === null) {
    return arranged;
  }

  const { slug, editKeyHash } = edit;
  const days = withStopOrders(trip.days, edit.orders);
  await Promise.all(
    days.map((after, at) => {
      const before = trip.days[at];
      return before === undefined || before === after
        ? undefined
        : refreshLegModes({ slug, editKeyHash, before, after }, repository, travelFor);
    }),
  );
  return arranged;
}

/**
 * Puts the stops of some of a trip's days in the orders given, as the planner
 * shows them: along a day, from one day to another, or several moves of either
 * kind at once. Turned away whole when it would give a day more stops than a
 * day holds.
 */
export async function arrangeStops(
  edit: StopsEdit,
  repository: TripRepository,
  travelFor: TravelFor,
): Promise<StopsArranged> {
  return arrange(await repository.findBySlug(edit.slug), edit, repository, travelFor);
}

/**
 * Moves one stop, named with the day it is to be on and its place there
 * counted from the top, so a place past the end puts it last. The same day is
 * a move along it. How long it is worth staying and the note on it go with it;
 * they are the place's, whichever day it is seen on.
 */
export async function moveStop(
  { slug, editKeyHash, ...move }: StopEdit & StopMove,
  repository: TripRepository,
  travelFor: TravelFor,
): Promise<StopsArranged> {
  const trip = await repository.findBySlug(slug);
  const orders = ordersAfterMove(trip?.days ?? [], move);
  if (orders.length === 0) {
    return { status: "refused" };
  }
  return arrange(trip, { slug, editKeyHash, orders }, repository, travelFor);
}
