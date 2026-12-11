import type { CityColors } from "@/core/model/city-colors";
import type { DayCity, DayId, IsoDate } from "@/core/model/day";
import type { TravelMode } from "@/core/model/leg";
import type { Place } from "@/core/model/place";
import type { StopId } from "@/core/model/stop";
import type { DayOrder } from "@/core/model/stop-order";
import type { Trip } from "@/core/model/trip";

/** Everything storage needs to open a new trip. The raw token never comes here. */
export interface NewTrip {
  /** What the traveller calls the trip. A trip is not one city. */
  readonly title: string;
  readonly timeZone: string;
  readonly startDate: IsoDate;
  /** Minutes from local midnight that each new day begins at. */
  readonly startAtMinutes: number;
  /** The trip's own city, where the map opens: the first it stops in. */
  readonly city: Omit<DayCity, "color">;
  /**
   * The city each day is in, first day first, one entry for every day the
   * trip has: null for a day in the trip's own city, which is how a day that
   * nobody has moved is kept.
   */
  readonly dayCities: readonly (Omit<DayCity, "color"> | null)[];
  readonly editKeyHash: EditKeyHash;
}

export interface CreatedTrip {
  readonly slug: string;
}

/**
 * The hash of the key out of a trip's edit link. A mutation is scoped to it in
 * the query that finds what it is about to change, so authorising and writing
 * are not two trips to the database.
 */
export type EditKeyHash = string;

/** A place to append to a day, already resolved to everything we store. */
export interface NewStop {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayId: DayId;
  /**
   * What the stop is to be known by, from a planner that has drawn it already
   * and goes on to speak of it by this. Left out, storage names it.
   */
  readonly stopId?: StopId;
  readonly place: Place;
  readonly stayMinutes: number;
  readonly travelMode: TravelMode;
}

/** A change to one stop. Only the fields present are written. */
export interface StopUpdate {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly stopId: string;
  /** Whole minutes at the place. Zero is legal and means a drive past. */
  readonly stayMinutes?: number;
  /** Null clears the note. Absent leaves it alone. */
  readonly note?: string | null;
}

/** Which end of a day is being written. */
export type DayEnd = "start" | "end";

/**
 * Where a day begins or where it finishes.
 *
 * A null place clears that end, which is how a day goes back to beginning at
 * its first stop.
 */
export interface DayEndpointUpdate {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayId: DayId;
  readonly which: DayEnd;
  readonly place: Place | null;
}

export type DayEndpointSet =
  | { readonly status: "set" }
  | { readonly status: "refused" };

/** When a day begins, as minutes from local midnight. */
export interface DayStartUpdate {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayId: DayId;
  readonly startAtMinutes: number;
}

export type DayStartSet =
  | { readonly status: "set" }
  | { readonly status: "refused" };

/**
 * Days moved to another city. Which days is decided above storage, from the
 * trip as it was read, so this writes exactly the days it is given.
 */
export interface DayCityUpdate {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayIds: readonly DayId[];
  /** Where the city is. Its colour is in `colors`, with every other city's. */
  readonly city: Omit<DayCity, "color">;
  /** The colours as they stand once the days have moved, written with them. */
  readonly colors: CityColors;
}

export type DayCitySet =
  | { readonly status: "set" }
  | { readonly status: "refused" };

/**
 * Two days of a trip changing places. A day's date is the trip's first day
 * plus its place, so each takes the other's number and date, and everything
 * on it goes with it.
 */
export interface DaySwap {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayId: DayId;
  readonly withDayId: DayId;
  /** Every city's colour as the days show it, written with the swap so none changes. */
  readonly colors: CityColors;
}

export type DaysSwapped =
  | { readonly status: "swapped" }
  | { readonly status: "refused" };

/**
 * A day put back to how a new day starts: nothing on it, no start or end
 * point, and leaving at the hour given. Its city and its place in the trip
 * stay as they are.
 */
export interface DayClear {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayId: DayId;
  /** Minutes from local midnight that the day leaves at again. */
  readonly startAtMinutes: number;
}

export type DayCleared =
  | { readonly status: "cleared" }
  | { readonly status: "refused" };

/**
 * A day taken off its trip. The days after it each move up a place, so they
 * take the date before the one they had, and the trip ends a day sooner.
 */
export interface DayRemoval {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayId: DayId;
  /** Every city's colour as the days left show it, written with the removal so none changes. */
  readonly colors: CityColors;
}

/** "only-day" is a day that cannot go: a trip keeps at least one. */
export type DayDeleted =
  | { readonly status: "deleted" }
  | { readonly status: "refused" }
  | { readonly status: "only-day" };

/** Which stop to take off its day. */
export interface StopRemoval {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly stopId: string;
}

/**
 * Days put in new orders, each as every stop it is to hold, stops going from
 * one of them to another where the orders say so (see withStopOrders, which
 * says what becomes of a stop none of them names, or one that has gone).
 */
export interface StopsArrangement {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly orders: readonly DayOrder[];
}

/**
 * Everything storage needs to change how one leg is travelled. The mode lives
 * on the stop the leg arrives at, or on the day itself for the leg out to where
 * the day ends, which is what the null stop means.
 */
export interface LegModeUpdate {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly dayId: DayId;
  readonly stopId: string | null;
  readonly mode: TravelMode;
}

/** Everything storage needs to change a trip's settings. */
export interface TripSettingsUpdate {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly title: string;
  /** The date of the first day. Later days follow it in order. */
  readonly startDate: IsoDate;
  readonly dayCount: number;
  /** Minutes from local midnight that a day added by this change begins at. */
  readonly startAtMinutes: number;
  /**
   * What the days added by this change are to be known by, first to last, as
   * a planner that named the day it asked for gives them. Storage names any
   * left out.
   */
  readonly addedDayIds?: readonly string[];
}

/** Which trip to remove, and the proof that it is the browser's to remove. */
export interface TripDeletion {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
}

/**
 * "refused" is one answer on purpose. A trip that is not there and a trip that
 * is not yours must not be told apart, or this becomes a way to test slugs.
 */
export type TripDeleted =
  | { readonly status: "deleted" }
  | { readonly status: "refused" };

export type SettingsUpdated =
  | { readonly status: "updated" }
  | { readonly status: "refused" };

export type StopAdded =
  | { readonly status: "added" }
  | { readonly status: "refused" };

export type LegModeSet =
  | { readonly status: "set" }
  | { readonly status: "refused" };

export type StopChanged =
  | { readonly status: "changed" }
  | { readonly status: "refused" };

/** Stops put in new orders, which is turned away when it would give a day more than a day holds. */
export type StopsArranged = StopChanged | { readonly status: "full" };

/**
 * The contract between the app and storage. Implementations translate Prisma
 * rows into the core model, so nothing above this line ever sees a Prisma type.
 */
export interface TripRepository {
  findBySlug(slug: string): Promise<Trip | null>;

  /**
   * The stored hash for a trip, or null when there is no such trip. Kept apart
   * from findBySlug so the secret never travels inside a core model type, and
   * so a read path has no way to reach it by accident.
   */
  findEditKeyHash(slug: string): Promise<string | null>;

  /**
   * How many times the trip has been changed (see Trip.revision), or null when
   * there is no such trip. One number, read by a page left open to learn
   * whether it is behind, and by every change once it is written, to say
   * which pages hold it.
   */
  findRevision(slug: string): Promise<number | null>;

  /** Allocates the slug, because only storage can see a collision. */
  create(trip: NewTrip): Promise<CreatedTrip>;

  /**
   * Renames a trip, moves its dates, and adds or removes days from the end.
   * Removing a day removes the stops on it. A day added is in the city the
   * last day was in, since a trip made longer is most often a stay made
   * longer.
   */
  updateSettings(update: TripSettingsUpdate): Promise<SettingsUpdated>;

  /**
   * Removes a trip and everything on it: its days, the stops on them, and the
   * places they point at. The slug stops resolving with it, so a link already
   * shared stops working, and there is nothing left to undo it from.
   */
  delete(removal: TripDeletion): Promise<TripDeleted>;

  /**
   * A place this trip has already stored, or null. Checked before any paid
   * lookup, so a place is fetched from the provider once and then belongs to us.
   */
  findPlaceByProviderId(slug: string, providerPlaceId: string): Promise<Place | null>;

  /** Appends a stop to the end of a day, storing the place if it is new. */
  addStop(stop: NewStop): Promise<StopAdded>;

  /**
   * Sets where a day begins or where it finishes, storing the place if it is
   * new to the trip. These are the trip's only checkpoints: a point the day
   * passes through, taking none of its time.
   */
  setDayEndpoint(update: DayEndpointUpdate): Promise<DayEndpointSet>;

  /**
   * Sets the time a day begins. Every time on the day follows from it, so this
   * is the one clock the day's own start point can be set to.
   */
  setDayStart(update: DayStartUpdate): Promise<DayStartSet>;

  /** Moves days to another city. Nothing on them moves with them. */
  setDayCity(update: DayCityUpdate): Promise<DayCitySet>;

  /**
   * Two days of the trip change places, with everything on them: their
   * stops, their two ends, when they leave and their city. Only their places
   * in the trip are written, so the days between them stay where they are. A
   * day on another trip, or the same day twice, moves nothing.
   */
  swapDays(swap: DaySwap): Promise<DaysSwapped>;

  /**
   * Takes everything off a day: its stops, with their stays and notes, and
   * its start and end points, and sets when it leaves again. Its city and its
   * place in the trip are kept. The places stay stored for the trip, as they
   * do when a stop is removed, so a place chosen again is not paid for twice.
   */
  clearDay(clear: DayClear): Promise<DayCleared>;

  /**
   * Takes a day off its trip, with everything on it, and moves every day
   * after it up a place, so positions stay contiguous from zero. The trip's
   * first date is kept, so each of those days takes the date before the one
   * it had. Never the last day left: a trip keeps at least one.
   */
  deleteDay(removal: DayRemoval): Promise<DayDeleted>;

  /** Changes how one leg of a day is travelled. */
  setLegMode(update: LegModeUpdate): Promise<LegModeSet>;

  /** Changes how long a stop lasts, or the note on it. */
  updateStop(update: StopUpdate): Promise<StopChanged>;

  /**
   * Takes a stop off its day. The stops after it close the gap, so positions
   * stay contiguous and the next stop added lands at the end.
   *
   * Fixed times stay with the positions here too: the stops that move down take
   * the times above them, and the day loses its last slot rather than the one
   * the departing stop was in. A day of a nine o'clock, a noon and a three
   * o'clock stays a day of a nine o'clock and a noon.
   */
  removeStop(removal: StopRemoval): Promise<StopChanged>;

  /**
   * Puts the stops of the days named in the orders given, along their own day
   * or from one of those days to another, all of it or none. How long a stop
   * lasts and the note on it go with it. Every day stays numbered from the top
   * without a gap. A day on another trip is refused, and so is an order that
   * would take a day past as many stops as a day holds.
   *
   * Never refused for the times it produces. Rearranging a day is allowed to
   * make it impossible, and the day says so where it is read.
   */
  arrangeStops(arrangement: StopsArrangement): Promise<StopsArranged>;
}
