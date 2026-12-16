import { CalendarIcon, ClockIcon, FileDownIcon, GlobeIcon, LinkIcon, RouteIcon } from "@/ui/icons";
import { RevealOnScroll } from "./reveal-on-scroll";

/**
 * What the planner does, each in the words somebody planning a trip would use
 * and search for. Every line is something the planner does today: the PDF's
 * map of each day is in the export as it opens.
 */
export const FEATURES = [
  {
    Icon: CalendarIcon,
    title: "Day by day",
    line: "Put places on each day, and drag them into the order you will visit them.",
  },
  {
    Icon: RouteIcon,
    title: "Real travel times",
    line: "See how long it takes to walk, drive or take public transport from one place to the next.",
  },
  {
    Icon: ClockIcon,
    title: "Opening hours checked",
    line: "Find out if a place will be closed by the time you get there.",
  },
  {
    Icon: GlobeIcon,
    title: "One city or several",
    line: "Spend a few days in one city and the rest in the next.",
  },
  {
    Icon: LinkIcon,
    title: "Share it with a link",
    line: "Send a read-only link to the people you are travelling with.",
  },
  {
    Icon: FileDownIcon,
    title: "Print it or save a PDF",
    line: "Export the trip as a PDF itinerary, with a map of each day.",
  },
] as const;

/**
 * Under the form and the way with AI, what plan2go does, for somebody who
 * has not used it yet and for a search engine reading the page. After them
 * rather than beside the headline, so a phone reaches the form first and a
 * desk's first screen stays the headline and the form, with this below.
 *
 * Its two columns are the pair's above it, the same 300px at least and the
 * same 56px apart, so each line stands under the column over it, and they
 * become one column where the pair does.
 *
 * On a desk, where it starts under the window's foot, its heading and then
 * its lines fade in as it is scrolled to (reveal-on-scroll.tsx). The hairline
 * over it is there from the start, so the page is seen to go on.
 */
export function WhatItDoes() {
  return (
    <section aria-labelledby="what-it-does" className="mt-14 border-t border-rule pt-10">
      <RevealOnScroll>
        <h2
          id="what-it-does"
          data-reveal-item
          className="font-display text-[clamp(22px,2.2vw,28px)] leading-[1.2] font-semibold tracking-[-0.01em] text-ink"
        >
          What plan2go does
        </h2>
        <ul className="mt-7 grid gap-x-14 gap-y-7 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
          {FEATURES.map(({ Icon, title, line }) => (
            <li key={title} data-reveal-item className="flex items-start gap-4">
              {/* Its middle level with the middle of the title's line, 21px
                  tall, rather than its top with the title's top. */}
              <span
                aria-hidden="true"
                className="-mt-2 grid size-9 shrink-0 place-items-center rounded-pill bg-terracotta-200 text-terracotta-800"
              >
                <Icon size={17} strokeWidth={2.75} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[16px] leading-[1.3] font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-[15px] leading-[1.55] text-pretty text-ink-muted">{line}</p>
              </div>
            </li>
          ))}
        </ul>
      </RevealOnScroll>
    </section>
  );
}
