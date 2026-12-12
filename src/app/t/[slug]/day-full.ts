import { MAX_STOPS_PER_DAY } from "@/core/model/day";
import { MAX_TRIP_DAYS } from "@/core/model/trip";

/*
 * What is said of a day, or a trip, that can take no more, to whoever asked it
 * to. By the planner, which can count the stops and the days it is showing and
 * says so before anything is sent, and by the server for whatever is sent all
 * the same, since the day may have been filled from somewhere else. One
 * sentence each way, so it does not matter which of them noticed.
 */

/** Said to someone adding a place to the day. */
export const DAY_FULL_FOR_PLACE = `This day already has ${String(MAX_STOPS_PER_DAY)} stops, which is as many as a day holds. Take one off, or put this place on another day.`;

/** Said to someone taking a stop from another day to it. */
export const DAY_FULL_FOR_STOP = `That day already has ${String(MAX_STOPS_PER_DAY)} stops, which is as many as a day holds. Take one off it first, or put this stop on another day.`;

/** Said to someone adding a day to a trip that already runs to as many as a trip may. */
export const TRIP_FULL = `A trip runs to ${String(MAX_TRIP_DAYS)} days at most. Delete a day before adding another.`;
