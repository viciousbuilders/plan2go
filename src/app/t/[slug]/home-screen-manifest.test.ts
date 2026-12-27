import { describe, expect, it } from "vitest";
import { homeScreenManifest, homeScreenManifestPath, tripPagePath } from "./home-screen-manifest";

const TRIP = { slug: "amber-quay-4k7n2q9mrv", title: "Hanoi with the kids" };
const KEY = "qAwukiQzUlFSqAwukiQzUlFSqAwukiQzUlFSqAwukiQ";
const ICONS = { small: "/media/small.png", large: "/media/large.png", maskable: "/media/maskable.png" };

describe("homeScreenManifestPath", () => {
  it("asks by the slug alone for the read only page", () => {
    expect(homeScreenManifestPath(TRIP.slug, null)).toBe(
      "/api/home-screen?slug=amber-quay-4k7n2q9mrv",
    );
  });

  it("carries the key for the planner, whose icon opens the planner", () => {
    const asked = new URL(homeScreenManifestPath(TRIP.slug, KEY), "https://plan2go.example");
    expect(asked.pathname).toBe("/api/home-screen");
    expect(asked.searchParams.get("slug")).toBe(TRIP.slug);
    expect(asked.searchParams.get("key")).toBe(KEY);
  });
});

describe("homeScreenManifest", () => {
  it("opens the read only page from the read only page's icon", () => {
    const manifest = homeScreenManifest(TRIP, null, ICONS);

    expect(manifest.start_url).toBe("/t/amber-quay-4k7n2q9mrv");
    expect(manifest.id).toBe(manifest.start_url);
    expect(manifest.name).toBe("Hanoi with the kids");
    expect(manifest.display).toBe("standalone");
  });

  it("opens the planner from the planner's icon, as an app apart from the reader's", () => {
    const reader = homeScreenManifest(TRIP, null, ICONS);
    const planner = homeScreenManifest(TRIP, KEY, ICONS);

    expect(planner.start_url).toBe(`/t/amber-quay-4k7n2q9mrv/edit/${KEY}`);
    expect(planner.id).not.toBe(reader.id);
  });

  it("keeps both links of the trip inside the app, and nothing else", () => {
    const manifest = homeScreenManifest(TRIP, KEY, ICONS);
    const scope = manifest.scope ?? "";

    expect(scope).toBe("/t/amber-quay-4k7n2q9mrv");
    expect(manifest.start_url?.startsWith(scope)).toBe(true);
    expect(tripPagePath(TRIP.slug, null).startsWith(scope)).toBe(true);
  });

  it("gives the two sizes Chrome asks for, and one Android may cut to its shape", () => {
    const icons = homeScreenManifest(TRIP, null, ICONS).icons ?? [];

    expect(icons.map((icon) => [icon.src, icon.sizes, icon.purpose ?? "any"])).toEqual([
      ["/media/small.png", "192x192", "any"],
      ["/media/large.png", "512x512", "any"],
      ["/media/maskable.png", "512x512", "maskable"],
    ]);
  });
});
