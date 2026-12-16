"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import "./reveal-on-scroll.css";

/**
 * Where the items are held back: on a desk, where the pair fills the first
 * screen and what follows it starts under the window's foot (page.tsx), on a
 * screen rather than a printed page, and for a reader who has not asked for
 * less motion. The stylesheet hides them under the same conditions, so a
 * window narrowed, or motion turned down, while they wait shows them at once.
 */
const WHERE = "screen and (width >= 64rem) and (prefers-reduced-motion: no-preference)";

/** What an item is found by. */
const ITEM = "[data-reveal-item]";

/** Each item rises 16px into place as it fades in, on the page's own curve. */
const ARRIVING: Keyframe[] = [
  { opacity: 0, translate: "0 16px" },
  { opacity: 1, translate: "0 0" },
];

/** Held at its start until its turn comes, so an item waiting is not seen early. */
const TIMING: KeyframeAnimationOptions = {
  duration: 600,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  fill: "backwards",
};

/** How long after the one before it each item starts, in reading order. */
const STAGGER = 60;

interface RevealOnScrollProps {
  readonly children: ReactNode;
}

/**
 * What it holds fades in as it is scrolled to, item after item, rather than
 * standing there already as the page comes down to it. The items are the
 * elements inside it marked `data-reveal-item`, taken in the order they are in
 * the page.
 *
 * Only for what starts out of sight. Until the script has run it is there as
 * any other part of the page is, for a reader without the script and for a
 * search engine, and it is hidden only once it is known to be under the
 * window's foot, so nobody sees it go. A page opened already scrolled to it,
 * or a window it is in from the start, shows it as it is.
 *
 * It comes in once a tenth of the window's height has been scrolled into it,
 * so its start is seen arriving rather than missed under the window's edge,
 * and once only: scrolled back up and down again, it stays.
 */
export function RevealOnScroll({ children }: RevealOnScrollProps) {
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const held = box.current;
    if (
      held === null ||
      typeof IntersectionObserver === "undefined" ||
      !window.matchMedia(WHERE).matches ||
      held.getBoundingClientRect().top < window.innerHeight
    ) {
      return;
    }
    held.dataset.reveal = "waiting";
    const watcher = new IntersectionObserver(
      (looks) => {
        if (!looks.some(({ isIntersecting }) => isIntersecting)) {
          return;
        }
        watcher.disconnect();
        // Asked again: a window narrowed, or motion turned down, since the
        // page opened shows them without the fading.
        if (window.matchMedia(WHERE).matches) {
          held.querySelectorAll(ITEM).forEach((item, at) => {
            item.animate(ARRIVING, { ...TIMING, delay: at * STAGGER });
          });
        }
        // In the same moment as the animations begin, each of which holds
        // its item at its start until its turn, so none shows early.
        held.removeAttribute("data-reveal");
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    watcher.observe(held);
    return () => {
      watcher.disconnect();
      // Never left hidden by a watch that has stopped.
      held.removeAttribute("data-reveal");
    };
  }, []);

  return (
    <div ref={box} className="reveal-on-scroll">
      {children}
    </div>
  );
}
