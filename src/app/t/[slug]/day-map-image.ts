import type { PlannedDay } from "@/features/day-planner/compute-trip";
import { drawnLegs } from "@/features/day-planner/export/day-map-source";
import { googleStaticMapUrl } from "@/adapters/maps/google-static-map";
import { googleMapsApiKey } from "@/server/places/google-key";

/** A drawn map: the bytes and what they are. */
export interface MapImage {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly contentType: string;
}

/**
 * The map of one day, drawn by the map service for the printed page. Null when
 * maps are not switched on for this server. Throws when the service could not
 * be reached, for whoever asked to say what to do about it.
 *
 * Drawn afresh every time and never kept here, as a place's photos are not:
 * the picture is theirs to show and not ours to hold.
 *
 * Shared by the map route, which hands the picture to the sheets on screen,
 * and the print page, which hands it to the server's own browser.
 */
export async function dayMapImage(day: PlannedDay): Promise<MapImage | null> {
  const apiKey = googleMapsApiKey();
  if (apiKey === null) {
    return null;
  }
  const url = googleStaticMapUrl(day.plan, drawnLegs(day));
  const answer = await fetch(`${url}&key=${encodeURIComponent(apiKey)}`, { cache: "no-store" });
  if (!answer.ok) {
    throw new Error(`Static map answered ${String(answer.status)}`);
  }
  return {
    bytes: new Uint8Array(await answer.arrayBuffer()),
    contentType: answer.headers.get("content-type") ?? "image/png",
  };
}

/** The picture as an address that carries it, for a page that must fetch nothing. */
export function inlineImage(image: MapImage): string {
  return `data:${image.contentType};base64,${Buffer.from(image.bytes).toString("base64")}`;
}
