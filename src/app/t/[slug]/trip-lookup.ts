import type { Metadata } from "next";
import { cache } from "react";
import type { Trip } from "@/core/model/trip";
import type { EditAccess } from "@/server/ownership/edit-access";
import { checkEditAccess } from "@/server/ownership/edit-access";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { homeScreenManifestPath } from "./home-screen-manifest";
import { SHARE_IMAGE_SIZE, shareImagePath, sharePreview } from "./share-preview";

/**
 * The trip at this slug, read once per request. The page and its title both
 * need it, and without this each would ask the database on its own for the
 * same row.
 */
export const tripBySlug = cache(
  async (slug: string): Promise<Trip | null> => prismaTripRepository.findBySlug(slug),
);

/** Whether this key edits the trip, checked once per request for the planner's page and its title alike. */
export const editAccessFor = cache(
  async (slug: string, key: string): Promise<EditAccess> =>
    checkEditAccess({ slug, presentedKey: key, repository: prismaTripRepository }),
);

/** Kept out of a search engine's results, and its links not followed on from. */
const NOT_LISTED = { index: false, follow: false } as const;

/** What a missing trip, or the planner's page with a wrong key, is called. */
const NOT_HERE: Metadata = { title: "plan2go", robots: NOT_LISTED };

/**
 * The trip's name and plan2go in the browser tab, and what a link to it
 * unfolds into in a message: the sentence saying how long, where and when,
 * over a picture of the trip at the full width the apps give one. A missing
 * trip is plan2go and nothing more.
 *
 * The same for the edit link, whose picture is drawn from the slug alone, so
 * the key is never in its address. A key that does not match is answered
 * with the page a missing trip gets, and with a missing trip's words here:
 * Next puts these into the page once it is in the browser, the page for a
 * missing trip too, so the key is checked here as the page checks it, and a
 * wrong key learns nothing here either.
 *
 * Neither page is for a search engine. A trip is somebody's family holiday,
 * found by whoever was sent its link, and an edit link posted somewhere
 * public and indexed would hand the trip to anyone who searched for it, since
 * the link is all the key there is. So both ask not to be listed, and not to
 * be followed on from, as the printed page does.
 *
 * Each page also says what it is on a Home Screen: its own manifest, which
 * opens the page it was added from, the planner's with its key, and the
 * trip's name for an iPhone to offer under the icon, rather than the tab's
 * name with plan2go on the end of it.
 */
export async function tripMetadata(slug: string, editKey: string | null): Promise<Metadata> {
  const [trip, access] = await Promise.all([
    tripBySlug(slug),
    editKey === null ? null : editAccessFor(slug, editKey),
  ]);
  if (trip === null || (access !== null && access.status !== "granted")) {
    return NOT_HERE;
  }
  const preview = sharePreview(trip);
  return {
    title: `${trip.title} | plan2go`,
    description: preview.sentence,
    robots: NOT_LISTED,
    manifest: homeScreenManifestPath(trip.slug, editKey),
    appleWebApp: { title: trip.title },
    openGraph: {
      type: "website",
      images: [
        {
          url: shareImagePath(trip.slug, preview.version),
          ...SHARE_IMAGE_SIZE,
          type: "image/png",
          alt: preview.alt,
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}
