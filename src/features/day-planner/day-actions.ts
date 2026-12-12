import type { TravelMode } from "@/core/model/leg";

/** What every one of these answers with. Null means it went through. */
export interface EditOutcome {
  readonly error: string | null;
  /**
   * How many times the trip had been changed once this was written, which a
   * page drawn from the trip at that count or later holds. Left out of one
   * turned away, and of one whose server never said.
   */
  readonly revision?: number;
}

/** A place found for one end of a day: what it is called, and where the provider has it. */
export interface ChosenEnd {
  readonly providerPlaceId: string;
  readonly name: string;
  readonly address: string | null;
}

/**
 * Told what became of a change: why it was turned away, or null once it has
 * gone through. Answers whether that can be seen where the change was asked
 * for. Most are on the screen as they are asked for, so the answer comes to
 * somebody who has gone on to something else, and where it was asked may have
 * gone with them, another day opened since or the sheet put away. The planner
 * then says it in the corner instead.
 */
export type Answer = (error: string | null) => boolean;

/**
 * Everything a day can be changed by, in one object.
 *
 * Passed in rather than imported, because a feature may not reach into the
 * routes that own the mutations, and passed together because they travel the
 * same three components down and a reader who cannot edit has none of them.
 *
 * One that gives nothing back is on the screen as it is asked for, and goes
 * back if it is refused. One that gives a promise is seen once it is saved.
 */
export interface DayActions {
  /** The stop the leg arrives at, or null for the leg out to where the day ends. */
  readonly changeLegMode: (
    input: { readonly stopId: string | null; readonly mode: TravelMode },
    answer: Answer,
  ) => void;

  /**
   * When the day leaves, as minutes from local midnight: the one clock on the
   * day, which every other time on it follows from.
   */
  readonly setDayStart: (input: { readonly startAtMinutes: number }, answer: Answer) => void;

  readonly setStay: (
    input: { readonly stopId: string; readonly stayMinutes: number },
    answer: Answer,
  ) => void;

  /**
   * Where the day begins or where it finishes: the two checkpoints a day has,
   * passed through rather than spent time at. On the day by the name and the
   * address it was chosen by, as a place added from a search is, and on the
   * map once it has been looked up.
   *
   * Setting where a day ends offers the same place to the next day as its
   * start, which is only written if that day has none of its own.
   */
  readonly setDayEndpoint: (
    input: { readonly which: "start" | "end"; readonly place: ChosenEnd },
    answer: Answer,
  ) => void;

  /** Takes that end off again, and the day goes back to beginning at its first stop, or finishing at its last. */
  readonly removeDayEndpoint: (input: { readonly which: "start" | "end" }, answer: Answer) => void;

  readonly setNote: (input: {
    readonly stopId: string;
    readonly note: string | null;
  }) => Promise<EditOutcome>;

  /**
   * Takes a stop off the day. Its card goes with it, and whatever was asked
   * from its card or its sheet, so there is nowhere to answer: a refusal brings
   * the stop back and the planner says why.
   */
  readonly removeStop: (input: { readonly stopId: string }) => void;

  /**
   * Where the stop lands, counted from the top of the day. Its times follow,
   * and another can be moved straight after it.
   */
  readonly moveStop: (
    input: { readonly stopId: string; readonly toPosition: number },
    answer: Answer,
  ) => void;

  /**
   * A stop taken to another day of the trip, landing at a place in that day's
   * order counted from the top. Its time there and its note go with it.
   */
  readonly moveStopToDay: (
    input: { readonly stopId: string; readonly dayId: string; readonly toPosition: number },
    answer: Answer,
  ) => void;

  /**
   * Starts the open day over: its stops and its two ends come off, and it
   * leaves at 09:00 again. Its city and its place in the trip stay. On the
   * day at once, and said in the corner if the server turns it away. Given
   * the stops the question said come off, and only those go.
   */
  readonly clearDay: (stopsTakenOff: readonly string[]) => void;

  /**
   * Takes the open day off the trip, with everything on it. The days after it
   * each move a day earlier, and the day that takes its place is opened. Off
   * the trip at once, and said in the corner if the server turns it away.
   * Given the stops the question said go with it, and only with those.
   */
  readonly deleteDay: (stopsTakenOff: readonly string[]) => void;
}
