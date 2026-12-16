import type { Metadata } from "next";
import Link from "next/link";
import { Credit } from "@/ui/credit";
import { SITE_DESCRIPTION } from "./site-description";

/**
 * The public face of the site: everything a person sees before they have a
 * trip. It owns the page shell and the footer, so a second page out here
 * inherits both instead of copying them.
 */
/**
 * What a link to the front door unfolds into when it is pasted into a
 * message: the picture drawn beside this file, opengraph-image.tsx, over the
 * name and the sentence, at the full width the apps give a picture. Set here
 * rather than on the root layout, so a trip's own link is not given the
 * front door's name in place of its trip's.
 */
export const metadata: Metadata = {
  // What the browser's tab says, and the line a search result is headed by:
  // the name, and what it is for someone who has never heard of it.
  title: "plan2go: trip planner with real travel times and PDF export",
  description: SITE_DESCRIPTION,
  openGraph: { type: "website", url: "/", title: "plan2go", description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image" },
};

const COLUMN = "mx-auto w-full max-w-[1060px] px-8";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className={`${COLUMN} flex grow flex-col justify-center pt-12 pb-16`}>{children}</main>
      <footer className="border-t border-rule bg-paper-sunken">
        {/* Side by side where they fit, and one under the other where they do
            not, centred either way. */}
        <div
          className={`${COLUMN} flex flex-wrap items-center justify-center gap-x-6 gap-y-2 py-6 text-meta text-ink-muted`}
        >
          <p>
            <Credit />
          </p>
          <Link
            href="/privacy"
            className="-my-2 py-2 underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
          >
            Privacy and terms
          </Link>
        </div>
      </footer>
    </div>
  );
}
