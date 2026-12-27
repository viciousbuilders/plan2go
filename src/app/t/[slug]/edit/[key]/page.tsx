import { notFound } from "next/navigation";
import { TripPage } from "../../trip-page";
import { editAccessFor, tripBySlug, tripMetadata } from "../../trip-lookup";
import { JUST_OPENED } from "./just-opened";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; key: string }>;
}) {
  const { slug, key } = await params;
  return tripMetadata(slug, key);
}

/**
 * The edit link: the key in the URL is the whole of the authority.
 *
 * A key that does not match is given the same page as a slug that does not
 * exist. Saying "wrong key" out loud would confirm the trip is there, which
 * turns this URL into a way to test slugs.
 */
export default async function TripEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; key: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug, key }, asked] = await Promise.all([params, searchParams]);

  // The check and the read are two round trips to the same database, and the
  // read is of a trip anyone holding the plain link may read anyway, so the
  // two go out together rather than one behind the other. The page's title
  // asked for both already, and each is made once a request.
  const [access, trip] = await Promise.all([editAccessFor(slug, key), tripBySlug(slug)]);
  if (access.status !== "granted" || trip === null) {
    notFound();
  }

  // Opened from the front page a moment ago, the link exists nowhere else yet,
  // so the planner first says to keep it (see just-opened.ts).
  return <TripPage trip={trip} editKey={key} justOpened={JUST_OPENED in asked} />;
}
