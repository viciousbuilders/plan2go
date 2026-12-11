import type { MetadataRoute } from "next";
import { LIVE_ORIGIN } from "./live-origin";

/**
 * The pages worth finding in a search, at /sitemap.xml: the front page, where
 * a trip is opened, and what the site keeps. No trip is here. A trip is
 * somebody's family holiday, found by whoever was sent its link.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${LIVE_ORIGIN}/` }, { url: `${LIVE_ORIGIN}/privacy` }];
}
