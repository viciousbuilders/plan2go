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
 * been found, or by the tokens the browser holds.
 */
function counted(trip: Prisma.TripWhereInput) {
  return db.trip.updateMany({ where: trip, data: { revision: { increment: 1 } } });
}

/** Two slugs colliding is a lottery win, so a handful of attempts is plenty. */
const SLUG_ATTEMPTS = 5;

const UNIQUE_CONSTRAINT = "P2002";

/** Higher than any day could hold, so a reorder never collides mid flight. */
const PARKING_OFFSET = 1000;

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
      select: { id: true, tripId: true, _count: { select: { stops: true } } },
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
          position: day._count.stops,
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
      db.trip.updateMany({
        where: trip,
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
      counted(trip),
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
      counted(trip),
    ]);
    return changed.count === 0 ? { status: "refused" } : { status: "changed" };
  },

  async removeStop(removal: StopRemoval): Promise<StopChanged> {
    const stop = await db.stop.findFirst({
      where: {
        id: removal.stopId,
        day: {
          trip: { slug: removal.slug, editKeyHash: removal.editKeyHash },
        },
      },
      select: { id: true, dayId: true, position: true },
    });
    if (stop === null) {
      return { status: "refused" };
    }

    // The stops after it close the gap in the same transaction, so a day is
    // never briefly missing a position and the next stop added lands at the end
    // rather than on top of an existing one. Parked out of the way first and
    // then moved down as one, because a day's positions are unique and a row
    // on its way down must not land on one that has not moved yet. Three
    // statements however long the day is.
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
      counted({ slug: removal.slug, editKeyHash: removal.editKeyHash }),
    ]);
    return { status: "changed" };
  },

  async arrangeStops({ slug, editKeyHash, orders }: StopsArrangement): Promise<StopsArranged> {
    // Scoped to the tokens the browser holds, so reading the days is also the
    // check that this trip may be changed, and a day on another trip moves
    // nothing rather than being taken on trust.
    const dayIds = new Set(orders.map((order) => order.dayId));
    const before = await db.day.findMany({
      where: { id: { in: [...dayIds] }, trip: { slug, editKeyHash } },
      select: {
        id: true,
        stops: { orderBy: { position: "asc" }, select: { id: true, position: true } },
      },
      relationLoadStrategy: "join",
    });
    if (before.length !== dayIds.size) {
      return { status: "refused" };
    }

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

    // A day's positions are unique, and a row on its way to its new place must
    // not land on one that has not moved yet. So every stop that moves is
    // parked out of the way first, and each lot of them then brought back to
    // where it goes, into places that nothing else is in by then.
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
      counted({ slug, editKeyHash }),
    ]);
    return { status: "changed" };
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
