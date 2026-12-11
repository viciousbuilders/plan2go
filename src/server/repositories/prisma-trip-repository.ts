import type {
  Day,
  Place as PlaceRow,
  Prisma,
  Stop as StopRow,
  TravelMode as DbTravelMode,
} from "@prisma/client";
import { Prisma as PrismaNamespace } from "@prisma/client";
import { z } from "zod";
import type { CityColors } from "@/core/model/city-colors";
import { cityKey, settleCityColors } from "@/core/model/city-colors";
import type { DayCity, DayEndpoint, DayPlan } from "@/core/model/day";
import { MAX_STOPS_PER_DAY } from "@/core/model/day";
import type { TravelMode } from "@/core/model/leg";
import type { Place } from "@/core/model/place";
import type { Stop } from "@/core/model/stop";
import { withStopOrders } from "@/core/model/stop-order";
import type { Trip } from "@/core/model/trip";
import { addDays } from "@/core/time/zoned";
import { db } from "../db";
import { openingHoursToJson, parseOpeningHours } from "../places/opening-hours";
import { createTripSlug } from "../trips/slug";
import type {
  CreatedTrip,
  DayCitySet,
  DayCityUpdate,
  DayClear,
  DayCleared,
  DayDeleted,
  DayRemoval,
  DayEndpointSet,
  DayEndpointUpdate,
  DayStartSet,
  DayStartUpdate,
  DaySwap,
  DaysSwapped,
  LegModeSet,
  LegModeUpdate,
  NewStop,
  StopChanged,
  StopRemoval,
  StopsArranged,
  StopsArrangement,
  StopUpdate,
  NewTrip,
  SettingsUpdated,
  StopAdded,
  TripDeleted,
  TripRepository,
  TripDeletion,
  TripSettingsUpdate,
} from "./trip-repository";

/**
 * The trip's own row for a place, made if this trip has not seen it before.
 *
 * Matched on the provider's identifier rather than upserted by primary key,
 * because that identifier is theirs and not ours. A pin dropped by hand has
 * none, so it can never be matched and is always a new row, which is right: two
 * pins dropped in the same spot are two things somebody meant separately.
 */
async function placeIdFor(tripId: string, place: Place): Promise<string> {
  const existing =
    place.providerPlaceId === null
      ? null
      : await db.place.findFirst({
          where: { tripId, providerPlaceId: place.providerPlaceId },
          select: { id: true },
        });
  if (existing !== null) {
    return existing.id;
  }

  const created = await db.place.create({
    data: {
      tripId,
      providerPlaceId: place.providerPlaceId,
      name: place.name,
      address: place.address,
      lat: place.position.lat,
      lng: place.position.lng,
      openingHours: openingHoursToJson(place.openingHours),
    },
    select: { id: true },
  });
  return created.id;
}

/**
 * One more change counted on the trip (see Trip.revision), put in the same
 * transaction as the change, so a page that holds the count holds the change
 * with it. Scoped the way the change is, by the trip's own id once that has
 * been found, or by the tokens the browser holds, and by what it is made to
 * where that may have gone since it was asked for: a change that finds nothing
 * to change is not counted, or every page open on the trip would be drawn
 * again for nothing.
 */
function counted(trip: Prisma.TripWhereInput) {
  return db.trip.updateMany({ where: trip, data: { revision: { increment: 1 } } });
}

/**
 * One more change counted, as above, but only while the trip still stands at
 * the count the change was worked out from. A change made in between has
 * counted it on, so this finds no trip and throws, which takes the whole
 * transaction back with it for `retriedOnClash` to work out again.
 */
function countedFrom(trip: { readonly slug: string; readonly editKeyHash: string }, revision: number) {
  return db.trip.update({
    where: { slug: trip.slug, editKeyHash: trip.editKeyHash, revision },
    data: { revision: { increment: 1 } },
    select: { revision: true },
  });
}

/** Two slugs colliding is a lottery win, so a handful of attempts is plenty. */
const SLUG_ATTEMPTS = 5;

const UNIQUE_CONSTRAINT = "P2002";

/** Higher than any day could hold, so a reorder never collides mid flight. */
const PARKING_OFFSET = 1000;

/**
 * How many times a change worked out from what it read is tried, each from a
 * fresh read. Two changes landing in the same moment is rare, three rarer still.
 */
const CLASH_ATTEMPTS = 3;

/**
 * What Prisma says of a change that met another made at the same moment: a
 * place in a day already taken, the trip counted on or a row gone since it was
 * read, or the database turning one of the two away.
 */
const CLASH_CODES: ReadonlySet<string> = new Set([UNIQUE_CONSTRAINT, "P2025", "P2034"]);

/**
 * Postgres's code for two transactions each waiting on the other, which the
 * database settles by turning one away. It reaches here as the driver's own
 * error, with no code of Prisma's.
 */
const DEADLOCK = "40P01";

function clashed(error: unknown): boolean {
  if (error instanceof PrismaNamespace.PrismaClientKnownRequestError) {
    return CLASH_CODES.has(error.code);
  }
  return (
    error instanceof Error &&
    typeof error.cause === "object" &&
    error.cause !== null &&
    "originalCode" in error.cause &&
    error.cause.originalCode === DEADLOCK
  );
}

/**
 * A change worked out from what it read of the trip, done again from a fresh
 * read when another change to the trip got in between: from another window,
 * from someone else holding the link, or from an assistant. Moved and taken
 * off at the same moment without this, a day's stops were left numbered
 * -1, 1, 2, and the next place added to it was turned away.
 */
async function retriedOnClash<Result>(
  change: () => Promise<Result>,
  attempts: number = CLASH_ATTEMPTS,
): Promise<Result> {
  try {
    return await change();
  } catch (error) {
    if (attempts <= 1 || !clashed(error)) {
      throw error;
    }
    return retriedOnClash(change, attempts - 1);
  }
}

const TRAVEL_MODE_FROM_DB: Readonly<Record<DbTravelMode, TravelMode>> = {
  WALK: "walk",
  DRIVE: "drive",
  TRANSIT: "transit",
};

const TRAVEL_MODE_TO_DB: Readonly<Record<TravelMode, DbTravelMode>> = {
  walk: "WALK",
  drive: "DRIVE",
  transit: "TRANSIT",
};

const tripInclude = {
  days: {
    orderBy: { position: "asc" },
    include: {
      startPlace: true,
      endPlace: true,
      stops: { orderBy: { position: "asc" }, include: { place: true } },
    },
  },
} satisfies Prisma.TripInclude;

type TripRow = Prisma.TripGetPayload<{ include: typeof tripInclude }>;
type DayRow = Day & {
  startPlace: PlaceRow | null;
  endPlace: PlaceRow | null;
  stops: (StopRow & { place: PlaceRow })[];
};

function toPlace(row: PlaceRow): Place {
  return {
    id: row.id,
    providerPlaceId: row.providerPlaceId,
    name: row.name,
    address: row.address,
    position: { lat: row.lat, lng: row.lng },
    openingHours: parseOpeningHours(row.openingHours),
  };
}

function toStop(row: StopRow & { place: PlaceRow }): Stop {
  return {
    id: row.id,
    place: toPlace(row.place),
    stayMinutes: row.stayMinutes,
    travelMode: TRAVEL_MODE_FROM_DB[row.travelMode],
    note: row.note,
  };
}

function toEndpoint(place: PlaceRow | null): DayEndpoint | null {
  if (place === null) {
    return null;
  }
  return { place: toPlace(place) };
}

/** A city and where it is, before the trip has said which colour it holds. */
type LocatedCity = Omit<DayCity, "color">;

/** The colours as stored. Parsed on the way out, never trusted. */
const storedColorsSchema = z.record(z.string(), z.number().int());

function storedColors(value: unknown): CityColors {
  const parsed = storedColorsSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

/**
 * The city a day has been moved to, or the trip's own when it has not. The
 * four columns are written together, so a day missing any of them was never
 * moved rather than half moved.
 */
function cityOf(row: DayRow, tripCity: LocatedCity | null): LocatedCity | null {
  if (row.cityName === null || row.cityLat === null || row.cityLng === null) {
    return tripCity;
  }
  return {
    providerPlaceId: row.cityPlaceId,
    name: row.cityName,
    position: { lat: row.cityLat, lng: row.cityLng },
  };
}

/** The date is the trip's first day plus this day's position, never a column. */
function toDay(row: DayRow, timeZone: string, startDate: string, city: DayCity | null): DayPlan {
  return {
    id: row.id,
    date: addDays(startDate, row.position),
    timeZone,
    label: row.label,
    start: toEndpoint(row.startPlace),
    end: toEndpoint(row.endPlace),
    startAtMinutes: row.startAtMinutes,
    stops: row.stops.map(toStop),
    endTravelMode: TRAVEL_MODE_FROM_DB[row.endTravelMode],
    city,
  };
}

/**
 * Every day's city with the colour it holds. Settled against the cities the
 * days are in as they are read, so a city nobody is in any more shows no
 * colour, and a city kept from before colours were shows the one it will be
 * given the next time the trip's cities are written.
 */
function withColors(row: TripRow, tripCity: LocatedCity | null): (DayCity | null)[] {
  const located = row.days.map((day) => cityOf(day, tripCity));
  const colors = settleCityColors(storedColors(row.cityColors), located);
  return located.map((city) =>
    city === null ? null : { ...city, color: colors[cityKey(city)] ?? 0 },
  );
}

function toTrip(row: TripRow): Trip {
  const tripCity: LocatedCity | null =
    row.cityName === null || row.centreLat === null || row.centreLng === null
      ? null
      : {
          providerPlaceId: row.cityPlaceId,
          name: row.cityName,
          position: { lat: row.centreLat, lng: row.centreLng },
        };
  const cities = withColors(row, tripCity);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    timeZone: row.timeZone,
    userId: row.userId,
    centre:
      row.centreLat === null || row.centreLng === null
        ? null
        : { lat: row.centreLat, lng: row.centreLng },
    cityName: row.cityName,
    days: row.days.map((day, index) =>
      toDay(day, row.timeZone, row.startDate, cities[index] ?? null),
    ),
    revision: row.revision,
  };
}

/** A stop as its place in its day is read, to be given another. */
interface PlacedStop {
  readonly id: string;
  readonly position: number;
}

/** Stops going to the same day by the same number of places, which one statement moves together. */
interface MovedTogether {
  readonly dayId: string;
  readonly by: number;
  readonly stopIds: string[];
}

/**
 * The stops whose place changes between two arrangements of the same days,
 * gathered by where they go and how far. A stop dragged along its day passes
 * the ones between, and they all close up by one place, so a move is two of
 * these however long the day is: the stop, and everything it passed.
 */
function movedTogether(
  before: readonly { readonly id: string; readonly stops: readonly PlacedStop[] }[],
  after: readonly { readonly id: string; readonly stops: readonly PlacedStop[] }[],
): readonly MovedTogether[] {
  const wasOn = new Map(before.flatMap((day) => day.stops.map((stop) => [stop.id, day.id])));
  const together = new Map<string, MovedTogether>();
  for (const day of after) {
    for (const [position, stop] of day.stops.entries()) {
      const by = position - stop.position;
      if (by === 0 && wasOn.get(stop.id) === day.id) {
        continue;
      }
      const key = `${day.id} ${String(by)}`;
      const moved = together.get(key) ?? { dayId: day.id, by, stopIds: [] };
      moved.stopIds.push(stop.id);
      together.set(key, moved);
    }
  }
  return [...together.values()];
}

function isSlugTaken(error: unknown): boolean {
  return (
    error instanceof PrismaNamespace.PrismaClientKnownRequestError &&
    error.code === UNIQUE_CONSTRAINT
  );
}

async function insert(trip: NewTrip, slug: string): Promise<CreatedTrip> {
  const created = await db.trip.create({
    data: {
      slug,
      title: trip.title,
      timeZone: trip.timeZone,
      startDate: trip.startDate,
      centreLat: trip.city.position.lat,
      centreLng: trip.city.position.lng,
      cityName: trip.city.name,
      cityPlaceId: trip.city.providerPlaceId,
      // Each city takes the next colour in the order the trip reaches it, so
      // the city the trip opens in, its first, holds the first.
      cityColors: settleCityColors(
        {},
        trip.dayCities.map((city) => city ?? trip.city),
      ),
      editKeyHash: trip.editKeyHash,
      days: {
        create: trip.dayCities.map((city, index) => ({
          position: index,
          startAtMinutes: trip.startAtMinutes,
          // All four together or none, as a day moved to a city is kept.
          cityPlaceId: city?.providerPlaceId ?? null,
          cityName: city?.name ?? null,
          cityLat: city?.position.lat ?? null,
          cityLng: city?.position.lng ?? null,
        })),
      },
    },
    select: { slug: true },
  });
  return { slug: created.slug };
}

/**
 * The only place in the app that knows Prisma exists. Everything it returns is
 * a core model type.
 */
export const prismaTripRepository: TripRepository = {
  async findBySlug(slug: string): Promise<Trip | null> {
    // One query with joins rather than one per level of the include. A trip is
    // four levels deep, and every page load reads it.
    const row = await db.trip.findUnique({
      where: { slug },
      include: tripInclude,
      relationLoadStrategy: "join",
    });
    return row === null ? null : toTrip(row);
  },

  async findEditKeyHash(slug: string): Promise<string | null> {
    const row = await db.trip.findUnique({ where: { slug }, select: { editKeyHash: true } });
    return row === null ? null : row.editKeyHash;
  },

  async findRevision(slug: string): Promise<number | null> {
    const row = await db.trip.findUnique({ where: { slug }, select: { revision: true } });
    return row === null ? null : row.revision;
  },

  async findPlaceByProviderId(slug: string, providerPlaceId: string): Promise<Place | null> {
    const row = await db.place.findFirst({
      where: { providerPlaceId, trip: { slug } },
    });
    return row === null ? null : toPlace(row);
  },

  async addStop(stop: NewStop): Promise<StopAdded> {
    // Scoped to the tokens the browser holds, so finding the day is also the
    // check that this trip may be changed.
    const day = await db.day.findFirst({
      where: {
        id: stop.dayId,
        trip: { slug: stop.slug, editKeyHash: stop.editKeyHash },
      },
      select: {
        id: true,
        tripId: true,
        // The place after the last stop, rather than as many as there are: a
        // day whose numbering was left with a gap still takes a new stop.
        stops: { orderBy: { position: "desc" }, take: 1, select: { position: true } },
      },
    });
    if (day === null) {
      return { status: "refused" };
    }

    const placeId = await placeIdFor(day.tripId, stop.place);
    await db.$transaction([
      db.stop.create({
        data: {
          id: stop.stopId,
          dayId: day.id,
          placeId,
          position: (day.stops[0]?.position ?? -1) + 1,
          stayMinutes: stop.stayMinutes,
          travelMode: TRAVEL_MODE_TO_DB[stop.travelMode],
        },
      }),
      counted({ id: day.tripId }),
    ]);
    return { status: "added" };
  },

  async setDayEndpoint(update: DayEndpointUpdate): Promise<DayEndpointSet> {
    // Scoped to the tokens the browser holds, so finding the day is also the
    // check that this trip may be changed.
    const day = await db.day.findFirst({
      where: {
        id: update.dayId,
        trip: { slug: update.slug, editKeyHash: update.editKeyHash },
      },
      select: { id: true, tripId: true },
    });
    if (day === null) {
      return { status: "refused" };
    }

    const placeId =
      update.place === null ? null : await placeIdFor(day.tripId, update.place);

    await db.$transaction([
      db.day.update({
        where: { id: day.id },
        data: update.which === "start" ? { startPlaceId: placeId } : { endPlaceId: placeId },
      }),
      counted({ id: day.tripId }),
    ]);
    return { status: "set" };
  },

  async setDayStart(update: DayStartUpdate): Promise<DayStartSet> {
    // Scoped to the tokens the browser holds, so finding the day is also the
    // check that this trip may be changed.
    const day = await db.day.findFirst({
      where: {
        id: update.dayId,
        trip: { slug: update.slug, editKeyHash: update.editKeyHash },
      },
      select: { id: true, tripId: true },
    });
    if (day === null) {
      return { status: "refused" };
    }

    await db.$transaction([
      db.day.update({
        where: { id: day.id },
        data: { startAtMinutes: update.startAtMinutes },
      }),
      counted({ id: day.tripId }),
    ]);
    return { status: "set" };
  },

  async setDayCity(update: DayCityUpdate): Promise<DayCitySet> {
    // Scoped to the tokens the browser holds, so the write is also the check
    // that this trip may be changed, and a day id from another trip moves
    // nothing rather than being taken on trust.
    // One transaction, because a day in a city that holds no colour, or a
    // colour held for a city nobody is in, is a trip half written.
    const trip = { slug: update.slug, editKeyHash: update.editKeyHash };
    const [moved] = await db.$transaction([
      db.day.updateMany({
        where: { id: { in: [...update.dayIds] }, trip },
        data: {
          cityPlaceId: update.city.providerPlaceId,
          cityName: update.city.name,
          cityLat: update.city.position.lat,
          cityLng: update.city.position.lng,
        },
      }),
      // Only while one of the days is still there: otherwise nothing moved,
      // and nothing is counted or coloured.
      db.trip.updateMany({
        where: { ...trip, days: { some: { id: { in: [...update.dayIds] } } } },
        data: { cityColors: { ...update.colors }, revision: { increment: 1 } },
      }),
    ]);
    return moved.count === 0 ? { status: "refused" } : { status: "set" };
  },

  async swapDays(swap: DaySwap): Promise<DaysSwapped> {
    // Scoped to the tokens the browser holds, so finding the two days is also
    // the check that this trip may be changed, and a day on another trip moves
    // nothing rather than being taken on trust.
    const trip = { slug: swap.slug, editKeyHash: swap.editKeyHash };
    const days = await db.day.findMany({
      where: { id: { in: [swap.dayId, swap.withDayId] }, trip },
      select: { id: true, position: true, tripId: true },
    });
    const one = days.find((day) => day.id === swap.dayId);
    const other = days.find((day) => day.id === swap.withDayId);
    if (one === undefined || other === undefined || one.id === other.id) {
      return { status: "refused" };
    }

    // A trip's positions are unique, so the one day is parked out of the way
    // while the other takes its place, then put in the place the other left.
    // The colours go in the same transaction, since a trip whose days moved
    // and whose cities' colours did not follow is a trip half written.
    await db.$transaction([
      db.day.update({ where: { id: one.id }, data: { position: one.position + PARKING_OFFSET } }),
      db.day.update({ where: { id: other.id }, data: { position: one.position } }),
      db.day.update({ where: { id: one.id }, data: { position: other.position } }),
      db.trip.update({
        where: { id: one.tripId },
        data: { cityColors: { ...swap.colors }, revision: { increment: 1 } },
      }),
    ]);
    return { status: "swapped" };
  },

  async clearDay(clear: DayClear): Promise<DayCleared> {
    // Scoped to the tokens the browser holds, so finding the day is also the
    // check that this trip may be changed.
    const day = await db.day.findFirst({
      where: { id: clear.dayId, trip: { slug: clear.slug, editKeyHash: clear.editKeyHash } },
      select: { id: true, tripId: true },
    });
    if (day === null) {
      return { status: "refused" };
    }

    // One transaction, so the day is never left with its stops gone and its
    // ends still on it. The way out to the end goes back to the walk a new
    // day has, since the end it led to is gone.
    await db.$transaction([
      db.stop.deleteMany({ where: { dayId: day.id } }),
      db.day.update({
        where: { id: day.id },
        data: {
          startPlaceId: null,
          endPlaceId: null,
          startAtMinutes: clear.startAtMinutes,
          endTravelMode: TRAVEL_MODE_TO_DB.walk,
        },
      }),
      counted({ id: day.tripId }),
    ]);
    return { status: "cleared" };
  },

  async deleteDay(removal: DayRemoval): Promise<DayDeleted> {
    // Scoped to the tokens the browser holds, so finding the day is also the
    // check that this trip may be changed. How many days the trip has comes
    // back on the same read.
    const day = await db.day.findFirst({
      where: {
        id: removal.dayId,
        trip: { slug: removal.slug, editKeyHash: removal.editKeyHash },
      },
      select: { id: true, position: true, tripId: true, trip: { select: { _count: { select: { days: true } } } } },
    });
    if (day === null) {
      return { status: "refused" };
    }
    if (day.trip._count.days <= 1) {
      return { status: "only-day" };
    }

    // One transaction, as a stop's removal is: the day goes, taking its stops
    // with it, and the days after it are parked out of the way and brought
    // back a place further up, since a trip's positions are unique. The
    // delete holds only while the trip has another day, so two removals at
    // once can never leave it with none; one that finds none fails whole.
    await db.$transaction([
      db.day.delete({
        where: { id: day.id, trip: { days: { some: { id: { not: day.id } } } } },
      }),
      db.day.updateMany({
        where: { tripId: day.tripId, position: { gt: day.position } },
        data: { position: { increment: PARKING_OFFSET } },
      }),
      db.day.updateMany({
        where: { tripId: day.tripId, position: { gt: day.position + PARKING_OFFSET } },
        data: { position: { decrement: PARKING_OFFSET + 1 } },
      }),
      db.trip.update({
        where: { id: day.tripId },
        data: { cityColors: { ...removal.colors }, revision: { increment: 1 } },
      }),
    ]);
    return { status: "deleted" };
  },

  async setLegMode(update: LegModeUpdate): Promise<LegModeSet> {
    // Scoped to the tokens the browser holds and to the day, so the write is
    // also the check that this trip may be changed, and a stop id from another
    // trip updates nothing rather than being taken on trust.
    const trip = { slug: update.slug, editKeyHash: update.editKeyHash };
    const mode = TRAVEL_MODE_TO_DB[update.mode];
    const [changed] = await db.$transaction([
      update.stopId === null
        ? db.day.updateMany({
            where: { id: update.dayId, trip },
            data: { endTravelMode: mode },
          })
        : db.stop.updateMany({
            where: { id: update.stopId, dayId: update.dayId, day: { trip } },
            data: { travelMode: mode },
          }),
      counted({
        ...trip,
        days: {
          some:
            update.stopId === null
              ? { id: update.dayId }
              : { id: update.dayId, stops: { some: { id: update.stopId } } },
        },
      }),
    ]);
    return changed.count === 0 ? { status: "refused" } : { status: "set" };
  },

  async updateStop(update: StopUpdate): Promise<StopChanged> {
    // Scoped to the tokens the browser holds, so finding the stop is also the
    // check that this trip may be changed.
    const trip = { slug: update.slug, editKeyHash: update.editKeyHash };
    const [changed] = await db.$transaction([
      db.stop.updateMany({
        where: { id: update.stopId, day: { trip } },
        data: {
          ...(update.stayMinutes === undefined ? {} : { stayMinutes: update.stayMinutes }),
          ...(update.note === undefined ? {} : { note: update.note }),
        },
      }),
      counted({ ...trip, days: { some: { stops: { some: { id: update.stopId } } } } }),
    ]);
    return changed.count === 0 ? { status: "refused" } : { status: "changed" };
  },

  async removeStop(removal: StopRemoval): Promise<StopChanged> {
    const trip = { slug: removal.slug, editKeyHash: removal.editKeyHash };
    return retriedOnClash(async (): Promise<StopChanged> => {
      // Read in one go with the trip's count, which the write below is made
      // from: where the stop stands, and so which stops close up behind it.
      const stop = await db.stop.findFirst({
        where: { id: removal.stopId, day: { trip } },
        select: {
          id: true,
          dayId: true,
          position: true,
          day: { select: { trip: { select: { revision: true } } } },
        },
        relationLoadStrategy: "join",
      });
      if (stop === null) {
        return { status: "refused" };
      }

      // The stops after it close the gap in the same transaction, so a day is
      // never briefly missing a position. Parked out of the way first and then
      // moved down as one, because a day's positions are unique and a row on
      // its way down must not land on one that has not moved yet. Four
      // statements however long the day is, the last of them the check that
      // nothing else changed the trip since it was read.
      await db.$transaction([
        db.stop.delete({ where: { id: stop.id } }),
        db.stop.updateMany({
          where: { dayId: stop.dayId, position: { gt: stop.position } },
          data: { position: { increment: PARKING_OFFSET } },
        }),
        db.stop.updateMany({
          where: { dayId: stop.dayId, position: { gt: stop.position + PARKING_OFFSET } },
          data: { position: { decrement: PARKING_OFFSET + 1 } },
        }),
        countedFrom(trip, stop.day.trip.revision),
      ]);
      return { status: "changed" };
    });
  },

  async arrangeStops({ slug, editKeyHash, orders }: StopsArrangement): Promise<StopsArranged> {
    const dayIds = new Set(orders.map((order) => order.dayId));
    return retriedOnClash(async (): Promise<StopsArranged> => {
      // Scoped to the tokens the browser holds, so reading the days is also the
      // check that this trip may be changed, and a day on another trip moves
      // nothing rather than being taken on trust. Read in one go with the
      // trip's count, which the write below is made from: every stop is moved
      // by how far it is from where it was read to be.
      const trip = await db.trip.findFirst({
        where: { slug, editKeyHash },
        select: {
          revision: true,
          days: {
            where: { id: { in: [...dayIds] } },
            select: {
              id: true,
              stops: { orderBy: { position: "asc" }, select: { id: true, position: true } },
            },
          },
        },
        relationLoadStrategy: "join",
      });
      if (trip === null || trip.days.length !== dayIds.size) {
        return { status: "refused" };
      }

      const before = trip.days;
      const after = withStopOrders(before, orders);
      const overfilled = after.some(
        (day, at) =>
          day.stops.length > MAX_STOPS_PER_DAY &&
          day.stops.length > (before[at]?.stops.length ?? 0),
      );
      if (overfilled) {
        return { status: "full" };
      }
      const moves = movedTogether(before, after);
      if (moves.length === 0) {
        return { status: "changed" };
      }

      // A day's positions are unique, and a row on its way to its new place
      // must not land on one that has not moved yet. So every stop that moves
      // is parked out of the way first, and each lot of them then brought back
      // to where it goes, into places that nothing else is in by then. Last,
      // the check that nothing else changed the trip since it was read.
      await db.$transaction([
        db.stop.updateMany({
          where: { id: { in: moves.flatMap((move) => move.stopIds) } },
          data: { position: { increment: PARKING_OFFSET } },
        }),
        ...moves.map(({ dayId, by, stopIds }) =>
          db.stop.updateMany({
            where: { id: { in: stopIds } },
            data: { dayId, position: { increment: by - PARKING_OFFSET } },
          }),
        ),
        countedFrom({ slug, editKeyHash }, trip.revision),
      ]);
      return { status: "changed" };
    });
  },

  async delete(removal: TripDeletion): Promise<TripDeleted> {
    // Scoped to the tokens the browser holds, so the read that finds the trip is
    // also the check that it may be changed. Nothing comes back for a trip that
    // is not there and nothing comes back for one that is not theirs, which is
    // the same answer we would have given anyway.
    const trip = await db.trip.findFirst({
      where: {
        slug: removal.slug,
        editKeyHash: removal.editKeyHash,
      },
      select: { id: true },
    });
    if (trip === null) {
      return { status: "refused" };
    }

    // One statement, and no transaction to wrap it in. The days and the places
    // hang off the trip with onDelete: Cascade and the stops hang off both, so
    // the row going takes every one of them with it.
    await db.trip.delete({ where: { id: trip.id } });

    return { status: "deleted" };
  },

  async updateSettings(update: TripSettingsUpdate): Promise<SettingsUpdated> {
    const trip = await db.trip.findFirst({
      where: { slug: update.slug, editKeyHash: update.editKeyHash },
      select: {
        id: true,
        _count: { select: { days: true } },
        days: {
          orderBy: { position: "desc" },
          take: 1,
          select: { cityPlaceId: true, cityName: true, cityLat: true, cityLng: true },
        },
      },
    });
    if (trip === null) {
      return { status: "refused" };
    }

    const had = trip._count.days;
    // Every day's date is the trip's start date plus its position, so moving the
    // trip moves all of them by writing one column. Only a change of length
    // touches the days themselves, and then only the ones at the end, which
    // are in whatever city the last day was: nulls, and so the trip's own
    // city, when the last day was never moved.
    const lastCity = trip.days[0] ?? {
      cityPlaceId: null,
      cityName: null,
      cityLat: null,
      cityLng: null,
    };
    const added = Array.from({ length: Math.max(0, update.dayCount - had) }, (_unused, index) => ({
      id: update.addedDayIds?.[index],
      tripId: trip.id,
      position: had + index,
      startAtMinutes: update.startAtMinutes,
      ...lastCity,
    }));

    // One transaction, because a trip whose days half moved is not a trip.
    await db.$transaction([
      db.trip.update({
        where: { id: trip.id },
        data: { title: update.title, startDate: update.startDate, revision: { increment: 1 } },
      }),
      ...(update.dayCount >= had
        ? []
        : [
            db.day.deleteMany({
              where: { tripId: trip.id, position: { gte: update.dayCount } },
            }),
          ]),
      ...(added.length === 0 ? [] : [db.day.createMany({ data: added })]),
    ]);

    return { status: "updated" };
  },

  async create(trip: NewTrip): Promise<CreatedTrip> {
    let lastCollision: unknown = new Error("Could not allocate a trip slug.");
    for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt += 1) {
      try {
        return await insert(trip, createTripSlug());
      } catch (error) {
        if (!isSlugTaken(error)) {
          throw error;
        }
        lastCollision = error;
      }
    }
    throw lastCollision;
  },
};
