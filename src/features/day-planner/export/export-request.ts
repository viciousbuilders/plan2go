import type { DayPlan } from "@/core/model/day";
import type { Ink, MapSize, Orientation, PaperSize, TextSize } from "./paper";

/**
 * What the traveller asked to take away on paper. The format is not in here
 * because there is one: the browser's print window, where saving as a PDF is.
 */
export interface ExportRequest {
  /**
   * The days to put on paper, in the trip's own order, each on a sheet of its
   * own. None when the cover alone is asked for, as the trip at a glance.
   */
  readonly dayIds: readonly string[];
  /** A sheet in front of the days: the trip's name, its dates, and every day at a glance. */
  readonly cover: boolean;
  /** A map of each day above its list. */
  readonly map: boolean;
  /** How much of the sheet the map takes. */
  readonly mapSize: MapSize;
  /** The note written on each stop. */
  readonly notes: boolean;
  /** How each stop is reached from the one before: the way, how long, how far. */
  readonly legs: boolean;
  /** The street address under each place. */
  readonly addresses: boolean;
  /** A ruled sheet after each day, for writing on. */
  readonly ruled: boolean;
  /** When each place is open, under its address. */
  readonly hours: boolean;
  /**
   * What each day comes to, in a strip under its name: when it leaves, when it
   * is over, how many stops and how long is spent travelling.
   */
  readonly stats: boolean;
  /** The paper the sheets are made for, and which way up. */
  readonly paper: PaperSize;
  readonly orientation: Orientation;
  /** How big the words are, for eyes and for paper that is small. */
  readonly text: TextSize;
  /** In the map's colours, or in ink alone for a printer without any. */
  readonly ink: Ink;
}

/**
 * What the export is until anything is chosen: each day with its map, the
 * travel between its stops, addresses, opening hours and the strip of what it
 * comes to. The cover, the notes on stops and a ruled sheet after each day are
 * there to add.
 */
export const DEFAULT_EXPORT: Omit<ExportRequest, "dayIds"> = {
  cover: false,
  map: true,
  mapSize: "large",
  notes: false,
  legs: true,
  addresses: true,
  ruled: false,
  hours: true,
  stats: true,
  paper: "a4",
  orientation: "portrait",
  text: "medium",
  ink: "colour",
};

/**
 * Whether a day of the trip is printed: one asked for, with something on it. A
 * day the trip does not have, or an empty one, is left out rather than refused,
 * since the sheets already know to skip a day they were not given.
 */
export function isPrinted(day: DayPlan, request: ExportRequest): boolean {
  return request.dayIds.includes(day.id) && day.stops.length > 0;
}

/** One string per distinct request, for telling one set of sheets from the next. */
export function exportRequestKey(request: ExportRequest): string {
  return [
    request.dayIds.join(","),
    request.cover ? "cover" : "",
    request.map ? `map-${request.mapSize}` : "",
    request.notes ? "notes" : "",
    request.legs ? "legs" : "",
    request.addresses ? "addresses" : "",
    request.ruled ? "ruled" : "",
    request.hours ? "hours" : "",
    request.stats ? "stats" : "",
    request.paper,
    request.orientation,
    request.text,
    request.ink,
  ].join("|");
}
