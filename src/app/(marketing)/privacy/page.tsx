import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import lockup from "../../../../logo/logo-text.png";

const TITLE = "Privacy and terms";

const DESCRIPTION = "What plan2go keeps, who can see it, and how to have it deleted.";

export const metadata: Metadata = {
  title: `${TITLE} | plan2go`,
  description: DESCRIPTION,
  alternates: { canonical: "/privacy" },
  openGraph: { type: "website", url: "/privacy", title: TITLE, description: DESCRIPTION },
};

const LINK =
  "font-semibold text-terracotta-700 underline underline-offset-2 hover:text-terracotta-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-[21px] leading-[1.25] font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

/**
 * What plan2go keeps and who can see it, in the words somebody about to type
 * in a family holiday would use.
 *
 * Every sentence is about something the code does, so a change there can make
 * one of them untrue: how long an answer is kept, what the daily clean-up
 * deletes, what a request is counted by, what is put in the browser. The
 * section on Google Maps is the one their agreement asks a site for, that it
 * uses Google Maps and that using it is subject to those two pages, and it
 * links to both.
 *
 * One column at a width that reads, as the site's other plain pages are, with
 * the lockup at its head as the way back.
 */
export default function PrivacyPage() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] grow flex-col gap-9 text-[16px] leading-[1.65] text-pretty text-ink-muted">
      <header className="flex flex-col items-start gap-6">
        <Link
          href="/"
          className="rounded-chip focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta"
        >
          <Image src={lockup} alt="plan2go, back to the start" width={150} height={56} preload />
        </Link>
        <h1 className="font-display text-[clamp(28px,3.2vw,42px)] leading-[1.14] font-semibold tracking-[-0.01em] text-ink">
          {TITLE}
        </h1>
        <p className="text-[17px]">
          plan2go has no accounts, no ads and no analytics. This page says what it keeps, who can
          see it, and how to have it deleted.
        </p>
      </header>

      <Section title="What a trip holds">
        <p>
          Whatever you put in it: its name, dates and cities, the places on each day with their
          addresses, where each day starts and ends, and your times and notes. Nothing asks for
          your name or a password, and your email address only if you ask for a trip&apos;s
          editing link to be emailed to you.
        </p>
      </Section>

      <Section title="Who can see a trip">
        <p>
          Anyone with its link can read it, and anyone with its editing link can change or delete
          it. The links are too long to guess, and search engines are asked to leave them out, but
          a link can be passed on. Leave out anything you would not want passed on with it, your
          home address included.
        </p>
      </Section>

      <Section title="How long things are kept">
        <p>
          A trip is kept until someone with its editing link deletes it, with Delete trip in the
          planner. It goes from plan2go at once, and from the backups of our database within 30
          days.
        </p>
        <p>
          Travel times from Google are kept for up to a month, and what it says about a place for a
          day or two, so that the same question is not asked twice. Then they are deleted. Its
          photos and map pictures are passed on to you and not kept.
        </p>
      </Section>

      <Section title="Your internet address">
        <p>
          To keep one visitor from using plan2go up for everyone, requests are counted by the
          internet address they come from. The address is scrambled before it is stored, and the
          count is deleted within two days. Vercel, which hosts plan2go, keeps records of requests
          of its own.
        </p>
      </Section>

      <Section title="Your email address">
        <p>
          When a trip is new, plan2go offers to email you its editing link. If you type your
          address for that, it is used to send that one email and is not kept by plan2go. The
          email is sent by Resend, which keeps a record of it, your address included, for 30
          days.
        </p>
      </Section>

      <Section title="Your browser">
        <p>
          plan2go sets no cookies. It keeps two things in your browser: how wide you made the
          panel beside the map, and any change you made to a trip that has not reached plan2go
          yet, such as one made with the connection down. That change is kept in the tab you made
          it in, until it has been sent or you close the tab, and never with your editing link.
          The map itself comes to you straight from Google, which sees your internet address and
          the part of the map you look at, and may set cookies of its own.
        </p>
      </Section>

      <Section title="Google Maps">
        <p>
          plan2go includes Google Maps features and content: the map, the search, the places and
          their photos, and the travel times. To get them, what you search for and where a trip
          goes are sent to Google. Using them is subject to the{" "}
          <a
            href="https://maps.google.com/help/terms_maps/"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            Google Maps End User Additional Terms of Service
          </a>{" "}
          and the{" "}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            Google Privacy Policy
          </a>
          .
        </p>
      </Section>

      <Section title="AI assistants">
        <p>
          An AI assistant you connect can read any trip whose link you give it, and change any trip
          whose editing link you give it. What happens to what it reads is up to the company that
          makes it.
        </p>
      </Section>

      <Section title="Check before you go">
        <p>
          Opening hours, travel times and places come from Google and can be wrong or out of date.
          Check anything your trip depends on. plan2go is free, and is offered as it is.
        </p>
      </Section>

      <Section title="Questions">
        <p>
          plan2go is made by viciousbuilders. To ask about any of this, or to have something taken
          down, write to us through{" "}
          <a
            href="https://viciousbuilders.com/#contact"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            viciousbuilders.com
          </a>
          .
        </p>
        <p className="mt-4 text-[14px]">Last changed on 16 December 2026.</p>
      </Section>
    </div>
  );
}
