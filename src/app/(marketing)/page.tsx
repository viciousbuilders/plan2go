import type { Metadata } from "next";
import Image from "next/image";
// Imported rather than served from public/, so Next sizes and hashes it.
import lockup from "../../../logo/logo-text.png";
import { LIVE_ORIGIN } from "../live-origin";
import { AiBox } from "./ai-box";
import { CreateTripForm } from "./create-trip-form";
import { HEADLINE, INTRO } from "./front-words";
import { SITE_DESCRIPTION } from "./site-description";
import { FEATURES, WhatItDoes } from "./what-it-does";

/**
 * The one address the front page goes by in a search. The page is served the
 * same with `?client=` after it, once for each AI app the setup dialog has
 * steps for, and a search engine that found those would otherwise list the
 * same page under each of them.
 */
export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * What the site is, told to search engines as data rather than left to them
 * to read off the page: its name, the other ways people write it, which
 * Google takes from this as the names a site goes by, and what it does.
 * Written once into the page and never shown.
 */
const ABOUT_THE_SITE = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${LIVE_ORIGIN}/#site`,
      name: "plan2go",
      alternateName: ["Plan 2 Go", "Plan to Go"],
      url: `${LIVE_ORIGIN}/`,
    },
    {
      "@type": "WebApplication",
      name: "plan2go",
      url: `${LIVE_ORIGIN}/`,
      description: SITE_DESCRIPTION,
      applicationCategory: "TravelApplication",
      operatingSystem: "Any",
      // What the page says it does, and the two things it says elsewhere.
      featureList: [
        ...FEATURES.map(({ title, line }) => `${title}. ${line}`),
        "Plan it with an AI assistant such as Claude or ChatGPT.",
        "No account needed.",
      ],
    },
  ],
};

/**
 * Built once and served as it is, from the edge nearest the reader, rather
 * than drawn afresh on every visit. Nothing on it depends on who is asking:
 * today, which the form opens on, is read from the reader's own clock in the
 * browser, the address an AI app is given from the browser's own, and the
 * zone a trip keeps is decided when it is opened.
 */
export default function MarketingPage() {
  return (
    /*
     * Drawn as the page was on 30 September 2026, commit 88a0335: what the
     * product is on one side, the form that starts one on the other, and
     * under the form the way to plan it with AI instead. Its words are the
     * ones in front-words.ts, which the picture a shared link unfolds into,
     * opengraph-image.tsx, is drawn from as well. The columns are
     * auto-fit rather than a breakpoint, so the pair splits when there is
     * room for both and stacks when there is not, without this page having
     * to name the width at which that happens. A column is 300px at least,
     * or the whole width where there is less, so a 320px phone is not given
     * a column wider than its room and the page pushed sideways.
     *
     * Aligned along their tops, as the canvas has them: the lockup sits level
     * with the top of the card, and the words hang from it.
     *
     * On a desk, 1024px wide and up, the pair is the first screen and nothing
     * else: at least the window's height less the 3rem the layout keeps over
     * it, with 3rem under it as well, and centred in what is left, so it
     * stands in the middle of the window and what plan2go does starts under
     * its foot, there once the page is scrolled rather than peeking in as it
     * opens. Measured against the window with a browser's bars out, so bars
     * folding away as a tablet scrolls do not push the section down. A window
     * too short for the pair gives it its own height, from the same top.
     * Narrower, the section follows straight on from the pair, as it did.
     */
    <>
      {/* As Next's guide gives it, with "<" escaped so nothing in the data
          could close the script early. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ABOUT_THE_SITE).replace(/</g, "\\u003c"),
        }}
      />
      <div className="grid items-start gap-14 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))] lg:min-h-[calc(100svh-3rem)] lg:content-center lg:pb-12">
      <div className="flex flex-col gap-[26px] pt-[6px]">
        <Image
          src={lockup}
          alt="plan2go"
          width={300}
          height={111}
          preload
          className="h-auto w-[min(300px,80%)]"
        />

        <h1 className="font-display text-[clamp(28px,3.2vw,42px)] leading-[1.14] font-semibold tracking-[-0.01em] text-pretty text-ink">
          {HEADLINE}
        </h1>

        <p className="max-w-[34ch] text-[17px] leading-[1.65] text-pretty text-ink-muted">
          {INTRO}
        </p>
      </div>

      {/* The form first, so the keys and a screen reader come to it before
          the way with AI, which is read after it as it is shown. */}
      <div className="flex flex-col gap-7">
        <CreateTripForm />
        <AiBox />
      </div>
      </div>

      <WhatItDoes />
    </>
  );
}
