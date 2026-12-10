import { afterEach, describe, expect, it, vi } from "vitest";
import type { Place } from "@/core/model/place";
import type { PlaceDetails, PlacesProvider } from "@/core/ports/places-provider";
import { lookUpPlace } from "./look-up-place";

const GARDEN: Place = {
  id: "garden",
  providerPlaceId: "g-garden",
  name: "Botanic Garden",
  address: null,
  position: { lat: -34.918, lng: 138.611 },
  openingHours: null,
};

const CHOSEN = { providerPlaceId: "g-garden", session: "s-1" };

/** Answers the details call with `details`, and nothing else. */
function providerAnswering(details: PlacesProvider["details"]): PlacesProvider {
  const unstubbed = (): Promise<never> =>
    Promise.reject(new Error("This stub only answers a place's details."));
  return {
    name: "stub",
    search: unstubbed,
    nearby: unstubbed,
    landmarks: unstubbed,
    details,
    card: unstubbed,
    photo: unstubbed,
  };
}

describe("lookUpPlace", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives the trip's own copy without asking the provider, so it works while that is down", async () => {
    const details = vi.fn(() => Promise.reject(new Error("down")));

    await expect(lookUpPlace(GARDEN, CHOSEN, providerAnswering(details))).resolves.toEqual({
      status: "found",
      place: GARDEN,
    });
    expect(details).not.toHaveBeenCalled();
  });

  it("asks the provider under the search the place was found in", async () => {
    const found: PlaceDetails = { ...GARDEN, timeZone: null };
    const details = vi.fn(() => Promise.resolve(found));

    await expect(lookUpPlace(null, CHOSEN, providerAnswering(details))).resolves.toEqual({
      status: "found",
      place: found,
    });
    expect(details).toHaveBeenCalledWith("g-garden", "s-1");
  });

  it("tells a place the provider does not know from a provider that does not answer", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const spent = new Error("Google Places answered 429 for one place.");

    await expect(
      lookUpPlace(null, CHOSEN, providerAnswering(() => Promise.resolve(null))),
    ).resolves.toEqual({ status: "no-such-place" });
    expect(logged).not.toHaveBeenCalled();

    await expect(
      lookUpPlace(null, CHOSEN, providerAnswering(() => Promise.reject(spent))),
    ).resolves.toEqual({ status: "unreachable" });
    // The reason is kept where an outage can be read about afterwards.
    expect(logged).toHaveBeenCalledWith("Looking up a place for a trip failed", spent);
  });
});
