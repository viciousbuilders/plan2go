import type { TravelMode } from "@/core/model/leg";

/** What every one of these answers with. Null means it went through. */
export interface EditOutcome {
  readonly error: string | null;
}

/** A stop moved along its day that went back to where it was, and why. */
export interface MoveRefused {
  readonly stopId: string;
  readonly words: string;
}

/** What a move along the day came to, for the stop's own card: null when it went through. */
export function moveRefused(stopId: string, { error }: EditOutcome): MoveRefused | null {
  return error === null ? null : { stopId, words: error };
}

/**
 * Everything a day can be changed by, in one object.
 *
 * Passed in rather than imported, because a feature may not reach into the
 * routes that own the mutations, and passed together because they travel the
 * same three components down and a reader who cannot edit has none of them.
 */
export interface DayActions {
  /** The stop the leg arrives at, or null for the leg out to where the day ends. */
  readonly changeLegMode: (input: {
    readonly stopId: string | null;
    readonly mode: TravelMode;
  }) => Promise<EditOutcome>;

  /**
   * When the day leaves, as minutes from local midnight: the one clock on the
   * day, which every other time on it follows from.
   */
  readonly setDayStart: (input: { readonly startAtMinutes: number }) => Promise<EditOutcome>;

  readonly setStay: (input: {
    readonly stopId: string;
    readonly stayMinutes: number;
  }) => Promise<EditOutcome>;

  /**
   * Where the day begins or where it finishes: the two checkpoints a day has,
   * passed through rather than spent time at. Null takes that end off again,
   * and the day goes back to beginning at its first stop.
   *
   * Setting where a day ends offers the same place to the next day as its
   * start, which is only written if that day has none of its own.
   */
  readonly setDayEndpoint: (input: {
    readonly which: "start" | "end";
    readonly providerPlaceId: string | null;
  }) => Promise<EditOutcome>;

  readonly setNote: (input: {
    readonly stopId: string;
    readonly note: string | null;
  }) => Promise<EditOutcome>;

  readonly removeStop: (input: { readonly stopId: string }) => Promise<EditOutcome>;

  /** Where the stop lands, counted from the top of the day. */
  readonly moveStop: (input: {
    readonly stopId: string;
    readonly toPosition: number;
  }) => Promise<EditOutcome>;

  /**
   * A stop taken to another day of the trip, landing at a place in that day's
   * order counted from the top. Its time there and its note go with it.
   */
  readonly moveStopToDay: (input: {
    readonly stopId: string;
    readonly dayId: string;
    readonly toPosition: number;
  }) => Promise<EditOutcome>;

  /**
   * Starts the open day over: its stops and its two ends come off, and it
   * leaves at 09:00 again. Its city and its place in the trip stay.
   */
  readonly clearDay: () => Promise<EditOutcome>;

  /**
   * Takes the open day off the trip, with everything on it. The days after it
   * each move a day earlier, and the day that takes its place is opened.
   */
  readonly deleteDay: () => Promise<EditOutcome>;
}
