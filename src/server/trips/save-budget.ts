import type { RateLimitPolicy } from "../rate-limit/window";

/**
 * Every change to a trip is counted against one budget per connection,
 * whether the planner makes it or a model does through the MCP route, so the
 * two together are held to what either is held to alone.
 *
 * Set against a script, not against someone planning. A change is something a
 * person does on purpose, a stop dropped, a time chosen, a note left as the
 * field is left, and one a second for a minute on end is more than anyone
 * planning a trip comes to.
 *
 * It is there for the bill as much as for our own tables. Most changes move
 * the moment the day sets out on the legs after them, a leg asked for at a new
 * moment is a new answer from Google, and a new stop is a new place and new
 * legs, so a loop of changes with nothing to stop it is a loop of paid calls.
 */
export const SAVE_POLICY: RateLimitPolicy = { windowSeconds: 60, maxRequests: 60 };

export const SAVE_ROUTE = "trip-save";
