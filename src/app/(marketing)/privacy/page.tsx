import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import lockup from "../../../../logo/logo-text.png";

const TITLE = "Privacy and terms";

const DESCRIPTION =
  "What plan2go keeps, who can see it, how to have it deleted, and the terms of using it.";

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

/** A page of somebody else's, opened beside this one. */
function ElsewhereLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
    </a>
  );
}

/** Points in a row, read as part of the sentence before them. */
function Points({ children }: { children: React.ReactNode }) {
  return <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-ink-faint">{children}</ul>;
}

/**
 * What plan2go keeps and who can see it, in the words somebody about to type
 * in a family holiday would use, and the terms of using it.
 *
 * Every sentence is about something the code does, so a change there can make
 * one of them untrue: how long an answer is kept, what the daily clean-up
 * deletes, what a request is counted by, what is put in the browser, which
 * company is sent what. The section on Google Maps is the one their agreement
 * asks a site's terms for: that it uses Google Maps, that using it is subject
 * to those two pages, linked, and that anything built on plan2go says the
 * same. The section on using plan2go holds what the providers hold us to,
 * nothing of Google's copied out in bulk or used to train a model and no email
 * to anyone but whoever asked for it, and the right to act on a breach, which
 * the same agreement asks a site to keep.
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
          see it and how to have it deleted, and the terms you agree to by using it.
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
          Travel times from Google are kept for up to a month. What you search for, and what Google
          says about the places it finds, are kept for a day or two. Both are kept so that the same
          question is not asked twice, and then deleted. Google&apos;s photos and map pictures are
          passed on to you and not kept.
        </p>
      </Section>

      <Section title="Your internet address">
        <p>
          To keep one visitor from using plan2go up for everyone, requests are counted by the
          internet address they come from. The address is scrambled before it is stored, and the
          count is deleted within two days. Vercel, which hosts plan2go, keeps records of requests
          of its own. If Google cannot say what time zone a new trip&apos;s city is in, the trip
          takes the one Vercel works out from your internet address.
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
          the part of the map you look at, and may set cookies of its own. A trip you put on your
          Home Screen keeps its link on your phone, the editing link if that is the page you put
          there, and Chrome on Android sends that link to Google to make the app, as it does for
          any site.
        </p>
      </Section>

      <Section title="Companies plan2go uses">
        <p>Each of these has a privacy policy of its own, linked from its name.</p>
        <Points>
          <li>
            <ElsewhereLink href="https://vercel.com/legal/privacy-notice">Vercel</ElsewhereLink>{" "}
            hosts plan2go, so every request passes through it.
          </li>
          <li>
            <ElsewhereLink href="https://neon.com/privacy-policy">Neon</ElsewhereLink> keeps
            plan2go&apos;s database: the trips, and the answers and counts above.
          </li>
          <li>
            <ElsewhereLink href="https://policies.google.com/privacy">Google</ElsewhereLink> draws
            the map and answers searches, places and travel times, as the next part says.
          </li>
          <li>
            <ElsewhereLink href="https://resend.com/legal/privacy-policy">Resend</ElsewhereLink>{" "}
            sends a trip&apos;s editing link when you ask for it by email.
          </li>
          <li>
            <ElsewhereLink href="https://discord.com/privacy">Discord</ElsewhereLink> is where we
            may be told that something on plan2go failed. The note says what failed, and never has
            a trip&apos;s link or an email address in it.
          </li>
        </Points>
      </Section>

      <Section title="Google Maps">
        <p>
          plan2go includes Google Maps features and content: the map, the search, the places and
          their photos, and the travel times. To get them, what you search for and where a trip
          goes are sent to Google. Using them is subject to the current versions of the{" "}
          <ElsewhereLink href="https://maps.google.com/help/terms_maps/">
            Google Maps End User Additional Terms of Service
          </ElsewhereLink>{" "}
          and the{" "}
          <ElsewhereLink href="https://policies.google.com/privacy">Google Privacy Policy</ElsewhereLink>
          .
        </p>
        <p>
          If you build plan2go into an app or site of your own, by way of its AI connection or
          otherwise, the terms of your app or site have to say the same: that it includes Google
          Maps features and content, and that using them is subject to those two pages.
        </p>
      </Section>

      <Section title="AI assistants">
        <p>
          An AI assistant you connect can read any trip whose link you give it, and change any trip
          whose editing link you give it. What it is told about places comes from Google, so the
          Google terms above apply to that too. What happens to what it reads is up to the company
          that makes it.
        </p>
      </Section>

      <Section title="Using plan2go">
        <p>Using plan2go means agreeing to this page. Do not use it to:</p>
        <Points>
          <li>copy places, reviews, photos, travel times or maps out of it in bulk</li>
          <li>train, test or improve an AI model with anything it shows you from Google</li>
          <li>email a trip&apos;s link to anyone but yourself</li>
          <li>get around its limits, or slow it down for everyone else</li>
          <li>
            put someone else&apos;s personal details in a trip without asking them, or anything
            against the law
          </li>
        </Points>
        <p>
          We may delete a trip, or stop a connection from using plan2go, that goes against this
          page or Google&apos;s terms.
        </p>
      </Section>

      <Section title="Check before you go">
        <p>
          Opening hours, travel times and places come from Google and can be wrong or out of date.
          plan2go is for planning, so check anything your trip depends on before you go. plan2go is
          free, and is offered as it is.
        </p>
      </Section>

      <Section title="Questions">
        <p>
          plan2go is made by viciousbuilders. To ask about any of this, or to have something taken
          down, write to us through{" "}
          <ElsewhereLink href="https://viciousbuilders.com/#contact">viciousbuilders.com</ElsewhereLink>
          .
        </p>
        <p className="mt-4 text-[14px]">Last changed on 28 December 2026.</p>
      </Section>
    </div>
  );
}
