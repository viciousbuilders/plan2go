import type { MetadataRoute } from "next";

/**
 * DESIGN.md's paper, the ground at the top of a phone's planner and of the
 * read only page: the window's colour while the app opens and the bar over
 * it once it has, so the two run on into the page. Written out here, as the
 * share card and the drawn maps write it, since a manifest cannot read the
 * stylesheet.
 */
const PAPER = "#f5ead8";

/** The pictures a Home Screen is given, each as the address it is served at. */
export interface HomeScreenIcons {
  /** 192 square, the smaller of the two sizes Chrome asks for. */
  readonly small: string;
  /** 512 square, the larger. */
  readonly large: string;
  /**
   * 512 square, with the pin inside the circle Android keeps when it cuts an
   * icon to its own shape.
   */
  readonly maskable: string;
}

/** The page an icon added from it opens: the planner with its key, or the read only page. */
export function tripPagePath(slug: string, editKey: string | null): string {
  const page = `/t/${encodeURIComponent(slug)}`;
  return editKey === null ? page : `${page}/edit/${encodeURIComponent(editKey)}`;
}

/**
 * Where a trip's page asks for its manifest. With the key for the planner,
 * since the icon it makes has to open the planner, and only the person's own
 * browser asks for it: a link's preview is drawn from the page and its
 * picture, never from this.
 */
export function homeScreenManifestPath(slug: string, editKey: string | null): string {
  const asked = new URLSearchParams({ slug });
  if (editKey !== null) {
    asked.set("key", editKey);
  }
  return `/api/home-screen?${asked.toString()}`;
}

/**
 * What a phone is told when the trip is put on its Home Screen: the trip's
 * name under the pin, opening the page it was added from as an app of its
 * own, without the browser round it.
 *
 * Each of a trip's two links is an app of its own, and each trip, so adding
 * a second never opens the first. Its scope is the trip, both links and the
 * printed page, so nothing inside it leaves the app, and the front page,
 * where New trip goes, opens in the browser.
 */
export function homeScreenManifest(
  trip: { readonly slug: string; readonly title: string },
  editKey: string | null,
  icons: HomeScreenIcons,
): MetadataRoute.Manifest {
  const opens = tripPagePath(trip.slug, editKey);
  return {
    id: opens,
    name: trip.title,
    start_url: opens,
    scope: tripPagePath(trip.slug, null),
    display: "standalone",
    background_color: PAPER,
    theme_color: PAPER,
    lang: "en",
    icons: [
      { src: icons.small, sizes: "192x192", type: "image/png" },
      { src: icons.large, sizes: "512x512", type: "image/png" },
      { src: icons.maskable, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
