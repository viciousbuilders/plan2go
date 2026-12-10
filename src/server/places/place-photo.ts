import type { PlaceImage, PlacesProvider } from "@/core/ports/places-provider";
import { placeCardFor } from "./place-card";

/**
 * One of a place's pictures, by its place and its position in the card
 * rather than by the provider's name for it. The name is long, it is not for
 * showing, and taking it from the browser would let anyone fetch any picture
 * on our account. This way only the pictures of a place already on a trip can
 * be asked for, and only at the widths the sheet draws.
 *
 * Asked of the provider every time and never kept here, unlike every other
 * answer of theirs: a picture is theirs to show and not ours to hold. So each
 * one is paid for whenever it is asked for, and what keeps that down is the
 * page asking only for a picture somebody can see.
 */
export async function placePhotoFor(
  providerPlaceId: string,
  at: number,
  maxWidthPx: number,
  provider: PlacesProvider,
  now: Date = new Date(),
): Promise<PlaceImage | null> {
  const photo = (await placeCardFor(providerPlaceId, provider, now))?.photos[at];
  return photo === undefined ? null : provider.photo(photo.name, maxWidthPx);
}
