import type { TravelMode } from "./leg";
import type { Place } from "./place";

export type StopId = string;

/**
 * A new stop gets an hour, until the traveller says otherwise. Here because
 * the planner draws a place as a stop the moment it is added, before the
 * server has put it on the day with the same hour. Whole minutes.
 */
export const DEFAULT_STAY_MINUTES = 60;

export interface Stop {
  readonly id: StopId;
  readonly place: Place;
  /** Whole minutes spent at the place. Zero is legal and means a drive past. */
  readonly stayMinutes: number;
  /** The mode used to travel from the previous point to this stop. */
  readonly travelMode: TravelMode;
  readonly note: string | null;
}
