import { createHash } from "node:crypto";
import { citiesOf } from "@/core/model/day-city";
import type { Trip } from "@/core/model/trip";
import { formatDateRangeInWords } from "@/core/time/date-range";
import { UNTITLED } from "@/server/trips/create-trip";

/**
 * What a link to a trip unfolds into when it is pasted into a message: a
 * picture of the trip, and a sentence under its name. Whoever the link is
 * sent to can tell which trip it is before opening it, a trip nobody has
 * named included.
 */
export interface SharePreview {
  /** The picture's largest line: the trip's name, or what the trip is when it has none. */
  readonly headline: string;
  /** "4 days in Tokyo" under a name, or null when the headline already says it. */
  readonly what: string | null;
  /** "3 to 6 March". Null only for a trip with no days, which a trip never is. */
  readonly when: string | null;
  /** "4 days in Tokyo, 3 to 6 March": the words under the link. */
  readonly sentence: string;
  /** The picture in words, for whoever cannot see it. */
  readonly alt: string;
  /**
   * Different whenever the picture would be, and part of its address, so an
   * app that kept the picture of the trip as it was asks for it again.
   */
  readonly version: string;
}

/** The picture's size, the one every app that unfolds a link draws at full width. */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;

/** Up to four cities are named. Past that, three are, and the rest are counted. */
const NAMED_CITIES = 4;

/** "Tokyo", "Tokyo and Kyoto", "Tokyo, Kyoto and Osaka", "Tokyo, Kyoto, Osaka and 3 more cities". */
function cityList(names: readonly string[]): string | null {
  if (names.length > NAMED_CITIES) {
    const named = names.slice(0, NAMED_CITIES - 1);
    return `${named.join(", ")} and ${String(names.length - named.length)} more cities`;
  }
  const last = names[names.length - 1];
  if (last === undefined) {
    return null;
  }
  return names.length === 1 ? last : `${names.slice(0, -1).join(", ")} and ${last}`;
}

export function sharePreview(trip: Trip): SharePreview {
  const days = trip.days.length;
  const count = `${String(days)} ${days === 1 ? "day" : "days"}`;
  const cities = cityList(citiesOf(trip.days).map((city) => city.name));
  const what = cities === null ? count : `${count} in ${cities}`;

  const first = trip.days[0];
  const last = trip.days[days - 1];
  const when =
    first === undefined || last === undefined ? null : formatDateRangeInWords(first.date, last.date);

  const sentence = when === null ? what : `${what}, ${when}`;
  // An untitled trip is called what it is: "Untitled trip" over the picture
  // would say nothing the person it was sent to can tell it apart by.
  const named = trip.title !== UNTITLED;
  const headline = named ? trip.title : what;
  const version = createHash("sha256")
    .update(JSON.stringify([headline, named ? what : null, when]))
    .digest("base64url")
    .slice(0, 12);

  return {
    headline,
    what: named ? what : null,
    when,
    sentence,
    alt: named ? `${trip.title}: ${sentence}` : sentence,
    version,
  };
}

/** Where the picture is drawn, with the version that says which picture it is. */
export function shareImagePath(slug: string, version: string): string {
  const query = new URLSearchParams({ slug, v: version });
  return `/api/share-image?${query.toString()}`;
}
