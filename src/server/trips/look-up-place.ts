import type { Place } from "@/core/model/place";
import type { PlacesProvider } from "@/core/ports/places-provider";

/** What a lookup that got no answer is reported as, the same words wherever it was made from. */
export const PLACE_LOOK_UP_FAILED = "Looking up a place for a trip failed";

/** The provider did not answer, it is down or our quota with it is spent, and why. */
export interface ProviderUnreachable {
  readonly status: "unreachable";
  readonly cause: unknown;
}

/** Why a chosen place could not be put on the trip. Nothing is written for either. */
export type PlaceNotLookedUp = { readonly status: "no-such-place" } | ProviderUnreachable;

export type PlaceLookedUp =
  | { readonly status: "found"; readonly place: Place }
  | PlaceNotLookedUp;

interface ChosenPlace {
  readonly providerPlaceId: string;
  /** The search it was found in, which the provider's own lookup ends. */
  readonly session: string | null;
}

/**
 * A place somebody chose, on its way onto the trip: the trip's own copy when
 * it holds one, and the provider's answer when it does not.
 *
 * It never throws for the provider. A throw here reaches the person adding the
 * place as no answer at all, so a provider that is down is given back as an
 * answer, with its reason, for whoever asked to report and to put into words.
 */
export async function lookUpPlace(
  stored: Place | null,
  chosen: ChosenPlace,
  provider: Pick<PlacesProvider, "details">,
): Promise<PlaceLookedUp> {
  if (stored !== null) {
    return { status: "found", place: stored };
  }
  try {
    const place = await provider.details(chosen.providerPlaceId, chosen.session);
    return place === null ? { status: "no-such-place" } : { status: "found", place };
  } catch (cause) {
    return { status: "unreachable", cause };
  }
}
