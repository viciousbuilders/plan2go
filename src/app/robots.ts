import type { MetadataRoute } from "next";
import { LIVE_ORIGIN } from "./live-origin";

/**
 * What search engines are told, at /robots.txt.
 *
 * Every page may be visited, trips included. A trip's pages ask not to be
 * listed from inside themselves (see trip-lookup.ts), and a page a search
 * engine is kept from is one whose asking it never reads: its address can
 * still be listed, with nothing said about it.
 *
 * The routes under /api are not pages, and several spend money each time they
 * answer: a place's photos, the drawn maps, the PDF. A search engine coming on
 * one through a trip shared in public is kept off them. Not the picture a link
 * to a trip unfolds into, which the apps showing it fetch as a search engine
 * does, and leave out where they are turned away.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/share-image"],
      disallow: "/api/",
    },
    sitemap: `${LIVE_ORIGIN}/sitemap.xml`,
  };
}
