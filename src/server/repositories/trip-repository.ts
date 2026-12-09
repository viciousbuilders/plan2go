import type { CityColors } from "@/core/model/city-colors";
import type { DayCity, DayId, IsoDate } from "@/core/model/day";
import type { TravelMode } from "@/core/model/leg";
import type { Place } from "@/core/model/place";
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

/** Where a stop is being dragged to, counted from the top of the day. */
export interface StopMove {
  readonly slug: string;
  readonly editKeyHash: EditKeyHash;
  readonly stopId: string;
  readonly toPosition: number;
}

/** The day a stop is being moved to, and where in it, counted from the top. */
export interface StopDayMove extends StopMove {
  readonly dayId: DayId;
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

/** A stop moved onto another day, which is turned away when that day is already full. */
export type StopDayMoved = StopChanged | { readonly status: "full" };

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
   * Moves a stop to another place in the order of its day.
   *
   * Fixed times stay with the positions, not with the places: a stop dragged
   * into the two o'clock slot happens at two o'clock, and the one it displaced
   * takes whatever time it was moved into. How long a place is worth staying
   * for belongs to the place and travels with it; when it happens is a property
   * of the day's shape.
   *
   * A move is never refused for the times it produces. Rearranging a day is
   * allowed to make it impossible, and the day says so where it is read.
   */
  moveStop(move: StopMove): Promise<StopChanged>;

  /**
   * Moves a stop onto another day of its trip, at a place in that day's order
   * counted from the top, kept inside the day so a place past the end is the
   * last. Its time there and its note go with it. The stops after it on the
   * day it left close the gap and the stops from where it lands make room, so
   * both days stay numbered from the top without a gap. A day on another trip
   * moves nothing, and the day it is on already is a move within that day. A
   * day that already holds as many stops as a day can takes no more.
   */
  moveStopToDay(move: StopDayMove): Promise<StopDayMoved>;
}
