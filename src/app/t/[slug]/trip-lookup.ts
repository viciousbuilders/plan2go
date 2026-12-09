import type { Metadata } from "next";
import { cache } from "react";
import type { Trip } from "@/core/model/trip";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";
import { SHARE_IMAGE_SIZE, shareImagePath, sharePreview } from "./share-preview";

/**
 * The trip at this slug, read once per request. The page and its title both
 * need it, and without this each would ask the database on its own for the
 * same row.
 */
export const tripBySlug = cache(
  async (slug: string): Promise<Trip | null> => prismaTripRepository.findBySlug(slug),
);

/** Kept out of a search engine's results, and its links not followed on from. */
const NOT_LISTED = { index: false, follow: false } as const;

/**
 * The trip's name and plan2go in the browser tab, and what a link to it
 * unfolds into in a message: the sentence saying how long, where and when,
 * over a picture of the trip at the full width the apps give one. A missing
 * trip is plan2go and nothing more.
 *
 * The same for the edit link, whose picture is drawn from the slug alone, so
 * the key is never in its address. A key that does not match is answered
 * with the page a missing trip gets, and Next gives that page the layouts'
 * words and not these, so a wrong key learns nothing here either.
 *
 * Neither page is for a search engine. A trip is somebody's family holiday,
 * found by whoever was sent its link, and an edit link posted somewhere
 * public and indexed would hand the trip to anyone who searched for it, since
 * the link is all the key there is. So both ask not to be listed, and not to
 * be followed on from, as the printed page does.
 */
export async function tripMetadata(slug: string): Promise<Metadata> {
  const trip = await tripBySlug(slug);
  if (trip === null) {
    return { title: "plan2go", robots: NOT_LISTED };
  }
  const preview = sharePreview(trip);
  return {
    title: `${trip.title} | plan2go`,
    description: preview.sentence,
    robots: NOT_LISTED,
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
