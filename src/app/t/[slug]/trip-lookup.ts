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
 */
export async function tripMetadata(slug: string): Promise<Metadata> {
  const trip = await tripBySlug(slug);
  if (trip === null) {
    return { title: "plan2go" };
  }
  const preview = sharePreview(trip);
  return {
    title: `${trip.title} | plan2go`,
    description: preview.sentence,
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
