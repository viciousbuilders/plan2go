"use server";

import { z } from "zod";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import { EDIT_KEY_PATTERN, hashEditKey } from "@/server/ownership/edit-key";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import type { StopsArranged } from "@/server/repositories/trip-repository";
import {
  arrangeStops,
  MAX_NOTE_LENGTH,
  MAX_STAY_MINUTES,
  removeStop,
  setStopNote,
  setStopStay,
} from "@/server/trips/edit-stop";
import { DAY_FULL_FOR_STOP } from "./day-full";
import type { SaveAnswer } from "./save-answer";
import { DAY_GONE, STOP_GONE, takenOffAlready, turnedAway, written } from "./save-answer";
import { saveRefusal } from "./save-refusal";
import { travelProviderFor } from "./travel";

const trip = {
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
};

const stopId = z.string().min(1).max(40);

const stop = { ...trip, stopId };

/**
 * The key arrives raw in the input and goes no further than this: everything
 * under it works from the hash, which is what storage holds.
 */
function scoped<T extends { readonly editKey: string }>(
  parsed: T,
): Omit<T, "editKey"> & { readonly editKeyHash: string } {
  const { editKey, ...rest } = parsed;
  return { ...rest, editKeyHash: hashEditKey(editKey) };
}

const staySchema = z.object({
  ...stop,
  stayMinutes: z.number().int().min(0).max(MAX_STAY_MINUTES),
});

const noteSchema = z.object({
  ...stop,
  note: z.string().max(MAX_NOTE_LENGTH).nullable(),
});

const removeSchema = z.object(stop);

/**
 * Each day whose stops are put in an order, with every stop it is to hold. A
 * day can have been given more stops than a day now holds before it held only
 * so many, so the list is let run past that; what a day may be brought to is
 * for the server to say, not for the shape of what it is sent.
 */
const arrangeSchema = z.object({
  ...trip,
  orders: z
    .array(z.object({ dayId: z.string().min(1).max(40), stopIds: z.array(stopId).max(200) }))
    .min(1)
    .max(MAX_TRIP_DAYS),
});

const UNREADABLE = "That change could not be read. Try it again.";

/** Which trip a change is to, and the hash of the key it came with. */
interface Asked {
  readonly slug: string;
  readonly editKeyHash: string;
}

/**
 * The key out of the edit link is hashed here and checked inside the query that finds the stop, so nothing is
 * written without one and no separate trip to the database is spent asking. A
 * stop that is not there and a trip that is not yours are given the same
 * sentence by anyone without the key: telling them apart turns this into a way
 * to test slugs. Whoever holds it is told `gone`, since what the change was
 * about has been taken off the trip since it was asked for.
 */
async function finish(
  asked: Asked,
  change: Promise<StopsArranged>,
  gone: string,
): Promise<SaveAnswer> {
  const result = await change;
  if (result.status === "refused") {
    return turnedAway(asked.slug, asked.editKeyHash, gone);
  }
  if (result.status === "full") {
    return { error: DAY_FULL_FOR_STOP };
  }
  return written(asked.slug);
}

export async function setStopStayAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }
  const parsed = staySchema.safeParse(input);
  if (!parsed.success) {
    return { error: UNREADABLE };
  }
  const asked = scoped(parsed.data);
  return finish(asked, setStopStay(asked, prismaTripRepository), STOP_GONE);
}

export async function setStopNoteAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: UNREADABLE };
  }
  const asked = scoped(parsed.data);
  return finish(asked, setStopNote(asked, prismaTripRepository), STOP_GONE);
}

/**
 * A stop taken off its day. One that is not there was taken off already, by
 * this same ask sent again once its answer was lost, or by someone else first,
 * and for whoever holds the key that is the change made.
 */
export async function removeStopAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: UNREADABLE };
  }
  const asked = scoped(parsed.data);
  const removed = await removeStop(asked, prismaTripRepository, travelProviderFor);
  return removed.status === "refused"
    ? takenOffAlready(asked.slug, asked.editKeyHash)
    : written(asked.slug);
}

/**
 * Stops let go in new places: along their day, on another day, or several of
 * either one after another, which the planner sends together as the order each
 * day ends up in, so the times are worked out once for where they all went.
 */
export async function arrangeStopsAction(input: unknown): Promise<SaveAnswer> {
  const refusal = await saveRefusal();
  if (refusal !== null) {
    return { error: refusal };
  }
  const parsed = arrangeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: UNREADABLE };
  }
  const asked = scoped(parsed.data);
  return finish(asked, arrangeStops(asked, prismaTripRepository, travelProviderFor), DAY_GONE);
}
