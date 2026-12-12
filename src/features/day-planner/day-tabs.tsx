"use client";

import type { KeyboardEvent } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useScrollBar } from "@/ui/use-scroll-bar";
import type { DayPlan } from "@/core/model/day";
import { CityDot } from "@/ui/city-dot";
import { FINGER_ROOM } from "@/ui/finger-room";
import { PlusIcon } from "@/ui/icons";
import type { Answer, EditOutcome } from "./day-actions";
import { useDayDrop } from "./day-drop";
import { canSlideDays, slideDay } from "./day-slide";
import { formatDayDate, formatDayTab } from "./format-day-date";
import { formatStops } from "./format-stops";
import type { Floating } from "./use-day-carry";
import { useDayCarry } from "./use-day-carry";
import { useRefusal } from "./unsaved/use-refusal";
import { useLocalToday } from "@/ui/use-local-today";
import "./day-tabs.css";
import { Notice } from "@/ui/notice";
import { Unfolding } from "@/ui/fold";

interface DayTabsProps {
  readonly days: readonly DayPlan[];
  readonly selectedIndex: number;
  readonly onSelect: (index: number) => void;
  /**
   * Puts one more empty day on the end, in the strip and opened as it is
   * pressed, and answers whoever pressed it if it is refused. Null for a
   * reader, who gets the strip and no way to change what is on it.
   */
  readonly onAddDay: ((answer: Answer) => void) | null;
  /**
   * Whether days put on the end, or new dates, are still being saved, a
   * moment, while which no day is picked up: a swap is sent as the days'
   * places in the trip, and the server does not have those places yet.
   */
  readonly adding: boolean;
  /**
   * Two days change places, by their places in the strip, each with
   * everything on it. Null for a reader, who moves nothing.
   */
  readonly onSwapDays: ((from: number, to: number) => Promise<EditOutcome>) | null;
  /**
   * The day a moving pill in the place sheet would take the open stop to,
   * while a pointer is on that pill, by its place in the strip; null the rest
   * of the time, and always for a reader.
   */
  readonly movingTo: number | null;
}

/**
 * What a day says under the pointer, to someone who may move it: what
 * dragging it does, and nothing else. Its city is not repeated there; the dot
 * says it, the pill in the search is the key to the dots, and a reader who
 * hears the strip is told the city with the date.
 */
const SWAP_HINT = "Drag onto another day to swap them";

/**
 * What is on the day, for a reader who hears the strip rather than sees it.
 * The tab draws only the day and its date, but which day it is and how full
 * it is are two different questions, and a reader choosing a tab is usually
 * asking them together.
 *
 * A day with no stops is said to have none rather than to be empty: it can
 * still start at the hotel and end at the station, and those are on it.
 */
function stopLine(day: DayPlan): string {
  const stops = day.stops.length;
  return stops > 0 ? formatStops(stops) : "no stops";
}

/**
 * A handle, not a summary: the day's number over its date, and nothing about
 * what is on it. The number came back once the line under the strip that
 * named the open day went, since the tab is now the only place it is said.
 *
 * Every tab as wide as the widest date needs, so the strip reads as a row of
 * days rather than a row of words, however narrow a Monday is beside a
 * Wednesday. A date wider than that still gets its room. 44 tall, the height
 * a finger needs, with the two lines four apart centred in it. Stated rather
 * than left to the lines and their padding, which came to 44.5 and put every
 * tab, and everything under the strip, on half a pixel.
 *
 * A pill inside the strip's pill, eight in from its edge, so the two curves
 * run alongside each other. Positioned, so each day is drawn over the chosen
 * day's pill sliding under them.
 *
 * The ring is drawn outside, the way it is on every other control: inside,
 * it was terracotta on the chosen day's dark pill, and hard to find. The
 * strip keeps the room for it.
 *
 * On a phone a day is a card of its own, the way design 1b of "PlanToGo
 * iPhone app" draws the strip, though without the dot it puts ahead of the
 * number: its number over its date over its city, centred in the card both
 * ways rather than laid from its left edge as the design has them, so a day
 * with no city stands in the middle of a card as tall as its neighbours. On
 * raised paper inside a hairline and rounded at the panel's radius. At least
 * eighty wide, so the strip reads as a row of days, and wider for a city with
 * a longer name.
 */
const TAB =
  "group/tab relative flex shrink-0 flex-col items-center justify-center rounded-pill border-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta lg:h-11 lg:min-w-[82px] lg:gap-1 lg:px-[15px] max-lg:min-w-20 max-lg:gap-[5px] max-lg:rounded-panel max-lg:border-[1.5px] max-lg:px-[13px] max-lg:pt-[10px] max-lg:pb-[11px]";

/**
 * The day's number: the one uppercase label in the product, at the micro
 * step. It names which day of the trip this is, the way a calendar heads a
 * column, and the date under it is what is read; in capitals it stays a
 * heading at a size that would otherwise be read as the same kind of text as
 * the date. Not spaced out: capitals at this step are already as wide as the
 * date under them wants them to be.
 */
const TAB_NUMBER = "text-micro/none font-semibold uppercase";

const TAB_DATE = "text-small/none font-semibold tabular-nums";

/**
 * What the chosen day stands on: raised paper under a floating control's
 * shadow, edged in a hairline, the way the trip's own row above the strip is
 * drawn. A ring rather than a border, so it takes no room and the pill is the
 * same size as the tab it stands under. Drawn by the strip's sliding pill,
 * and by the chosen tab itself until that pill has been laid; on a desk only,
 * since on a phone the chosen day is its filled card.
 */
const RAISED = "bg-paper-raised shadow-sm ring-1 ring-rule";

const RAISED_ON_A_DESK = "lg:bg-paper-raised lg:shadow-sm lg:ring-1 lg:ring-rule";

/**
 * A day's card on a phone. The chosen day is filled in the accent's deepest
 * brown with its words in paper, as a chosen chip is anywhere in the product;
 * today, when it is not chosen, is in sage, the strip's second voice for it
 * on a desk too; any other day is on raised paper inside a hairline, and
 * takes the step every control on paper takes under the pointer.
 *
 * The chosen day paints its own fill only until the strip's sliding card has
 * been laid over it (see day-tabs.css), and from then on is drawn as any other
 * day under it, so a card the slider has left, or not yet reached, is never a
 * second chosen day.
 */
function dayCard(selected: boolean, isToday: boolean): string {
  if (selected) {
    return isToday
      ? "max-lg:border-terracotta-800 max-lg:bg-terracotta-800 max-lg:text-paper max-lg:group-data-[placed]/days:border-sage-200 max-lg:group-data-[placed]/days:bg-sage-100 max-lg:group-data-[placed]/days:text-sage-800"
      : "max-lg:border-terracotta-800 max-lg:bg-terracotta-800 max-lg:text-paper max-lg:group-data-[placed]/days:border-rule max-lg:group-data-[placed]/days:bg-paper-raised max-lg:group-data-[placed]/days:text-ink";
  }
  return isToday
    ? "max-lg:border-sage-200 max-lg:bg-sage-100 max-lg:text-sage-800 max-lg:hover:bg-sage-200"
    : "max-lg:border-rule max-lg:bg-paper-raised max-lg:text-ink max-lg:hover:bg-paper-sunken";
}


/**
 * A day offered as somewhere to let a carried stop go: dashed, as everything
 * still to be chosen is, in the dashed outlines' own ink.
 *
 * On a desk the dash is the day's own edge, drawn just inside it, so days
 * side by side keep the four pixels between them clear, the way a card under
 * a drop has its dash for an edge. Drawn two pixels out, as the focus ring
 * is, the dashes of neighbouring days ran into one another. A phone's cards
 * keep it two pixels out, where the strip's room for a ring holds it whole.
 */
const OFFERED =
  "outline-[1.5px] outline-offset-2 outline-dashed outline-rule-strong lg:-outline-offset-[1.5px]";

/**
 * The day the stop is over, which is where letting go takes it: the dash
 * takes the accent at a card's drop width, over the step a day takes under
 * the pointer, which a drag does not give it. On a desk on the day's own
 * edge, as above.
 */
const OVER =
  "bg-paper-sunken text-ink outline-2 outline-offset-2 outline-dashed outline-terracotta lg:-outline-offset-2";

/**
 * The day a moving pill in the place sheet is aimed at, on a desk: ringed as
 * the day a carried stop is over, since pressing the pill does what letting
 * the stop go there would, and on the ground the day takes under the pointer,
 * which the tab works out with the rest of its colours. The chosen day keeps
 * its raised pill inside the ring.
 */
const AIMED = "lg:outline-2 lg:-outline-offset-2 lg:outline-dashed lg:outline-terracotta";

/** How long the strip waits, once no day is aimed at, before going back to where it was. */
const BACK_AFTER_MS = 250;

/**
 * A carried day, drawn over the page where the pointer or the finger has
 * taken it: lifted onto the small shadow, and on a desk onto the chosen day's
 * raised paper, so it is a day being carried rather than its words floating
 * loose, while a phone's card keeps its own colours. At half strength on
 * both, as a stop card carried by a pointer is, so the day it is over shows
 * through it, dashed edge and all, and can be read before it is let go on;
 * solid, it hid the very day it was being taken to.
 */
const LIFTED = "shadow-sm opacity-50 lg:bg-paper-raised lg:ring-1 lg:ring-rule";

/**
 * A carried day's own place in the strip, while it is drawn over the page
 * instead: left empty, and on a desk the chosen day's pill stays there. On a
 * phone the day's card stays, in its own colours with none of its words, the
 * empty card a desk's pill is, so the strip keeps the shape of the place the
 * day left rather than a gap in it. Unseen rather than taken out, since it is
 * the day the pointer's or the finger's movements still come to, and the
 * hand that grabs stays closed over it.
 */
const LEFT_BEHIND = "cursor-grabbing lg:opacity-0 max-lg:*:opacity-0";

/**
 * What a day in the strip shows, the same in the strip and in the picture of
 * a carried day, and hidden from a screen reader, which hears the day said in
 * full on the tab instead.
 */
function DayFace({ day, index }: { readonly day: DayPlan; readonly index: number }) {
  return (
    <>
      {/* The city's dot leads the number, so days with the same dot are in
          the same city and the pill in the search, which carries the dot and
          the name, is the key to them; a day with no city has no dot and no
          gap kept for one. */}
      <span
        aria-hidden="true"
        className={`flex items-center gap-1 ${TAB_NUMBER} tabular-nums max-lg:hidden`}
      >
        {day.city === null ? null : <CityDot slot={day.city.color} size={7} />}
        {`Day ${String(index + 1)}`}
      </span>
      <span aria-hidden="true" className={`${TAB_DATE} max-lg:hidden`}>
        {formatDayTab(day.date)}
      </span>

      {/* The phone's card: the day's number, the date at the body step in
          bold under it, and the city under the date, quieter. The number and
          the city are drawn at the card's own colour, a little faded, so they
          read as said about the date. */}
      <span aria-hidden="true" className={`${TAB_NUMBER} opacity-80 lg:hidden`}>
        {`Day ${String(index + 1)}`}
      </span>
      <span aria-hidden="true" className="text-body/none font-bold tabular-nums lg:hidden">
        {formatDayTab(day.date)}
      </span>
      {day.city === null ? null : (
        <span aria-hidden="true" className="text-micro/none font-medium opacity-75 lg:hidden">
          {day.city.name}
        </span>
      )}
    </>
  );
}

/**
 * A carried day, drawn over everything on the page where the pointer or the
 * finger has taken it, so the strip, which clips whatever leaves it, does not
 * cut it off: the same day in the same colours and at the same size, lifted
 * and at half strength. A picture for the eye only. The pointer goes through
 * it to whatever is under it, and the day itself stays in the strip, holding
 * the pointer.
 */
function CarriedDay({
  day,
  index,
  selected,
  isToday,
  at,
}: {
  readonly day: DayPlan;
  readonly index: number;
  readonly selected: boolean;
  readonly isToday: boolean;
  readonly at: Floating;
}) {
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-50"
      style={{ left: at.left, top: at.top, width: at.width, height: at.height }}
    >
      <div
        className={`${TAB} h-full w-full ${isToday ? "lg:text-sage-800" : "lg:text-ink-muted"} ${dayCard(selected, isToday)} ${LIFTED}`}
      >
        <DayFace day={day} index={index} />
      </div>
    </div>,
    document.body,
  );
}

/**
 * A day that a finger can hold to pick up: no text to select under a held
 * finger, and no menu of the phone's own.
 */
const HOLDABLE = "select-none [-webkit-touch-callout:none]";

/** A day sliding into the strip moves over the 250ms on the curve the chosen day's pill does. */
const ARRIVAL: KeyframeAnimationOptions = {
  duration: 250,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

export function DayTabs({
  days,
  selectedIndex,
  onSelect,
  onAddDay,
  adding,
  onSwapDays,
  movingTo,
}: DayTabsProps) {
  const root = useRef<HTMLDivElement | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const list = useRef<HTMLDivElement | null>(null);
  const addButton = useRef<HTMLButtonElement | null>(null);
  /**
   * The days the strip held when it was last drawn, and where the button
   * that adds one stood then, for a day added since to slide in.
   */
  const drawn = useRef<{ readonly ids: ReadonlySet<string>; readonly addAt: number | null } | null>(
    null,
  );
  /**
   * Today on the reader's own clock, which is the day they mean by it. It
   * matches no day at all on a trip that has not started or is over, which
   * is the ordinary case for a trip being planned, so nothing is marked then.
   */
  const today = useLocalToday();
  const watchStrip = useScrollBar("x");
  const [error, setError] = useState<string | null>(null);
  /** Why the last day added went again, said under the strip while it can be seen there. */
  const addRefusal = useRefusal(root);
  /**
   * A stop carried off the open day. Every other day takes it while it is,
   * by the browser's drag under a pointer, and by a finger, which finds the
   * days by the mark each one carries.
   */
  const dayDrop = useDayDrop();

  /**
   * A day carried onto another, and the two changing places while that is
   * written. The strip shows them swapped at once; until the answer lands no
   * other day is picked up, and a refusal is said under the strip, where a
   * day that could not be added is.
   */
  const [swapping, setSwapping] = useState(false);
  const swap = (from: number, to: number): void => {
    if (onSwapDays === null) {
      return;
    }
    setError(null);
    addRefusal.clear();
    setSwapping(true);
    void onSwapDays(from, to).then((outcome) => {
      setError(outcome.error);
      setSwapping(false);
    });
  };
  const movable = onSwapDays !== null;
  const carry = useDayCarry({
    list,
    tabs,
    onSwap: movable ? swap : null,
    ready: !swapping && !adding && days.length > 1 && !dayDrop.carrying,
  });
  const lifted = carry.lifted;
  /** The day carried, for the picture of it drawn over the page on a desk. */
  const carriedDay = lifted === null ? undefined : days[lifted.index];

  /**
   * The new day is the last one, and it is opened as it is pressed: adding a
   * day is asking for somewhere to put something, so landing on it is the
   * next thing wanted.
   */
  const add = (): void => {
    if (onAddDay === null) {
      return;
    }
    setError(null);
    onAddDay(addRefusal.asked());
  };

  /**
   * Lays the chosen day's pill under the chosen day. Told to the stylesheet
   * rather than held as state, since only the pill moves and the transition
   * in day-tabs.css does the moving. Said again whenever the list changes
   * size, which is when a tab can have moved without a new day being chosen.
   *
   * Marked placed once it has been, and not before: until then the chosen
   * tab paints its own pill, so the strip is right from the first paint,
   * before anything here has run.
   */
  useLayoutEffect(() => {
    const strip = list.current;
    if (strip === null) {
      return;
    }
    const place = (): void => {
      const tab = tabs.current[selectedIndex];
      if (tab === undefined || tab === null) {
        return;
      }
      strip.style.setProperty("--pill-x", `${String(tab.offsetLeft)}px`);
      strip.style.setProperty("--pill-w", `${String(tab.offsetWidth)}px`);
      // How far down and how tall, for a phone's sliding card, which is the
      // card's whole shape where a desk's pill is the strip's own height.
      strip.style.setProperty("--pill-y", `${String(tab.offsetTop)}px`);
      strip.style.setProperty("--pill-h", `${String(tab.offsetHeight)}px`);
      strip.dataset.placed = "";
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(strip);
    return () => {
      observer.disconnect();
    };
  }, [selectedIndex, days]);

  /**
   * A day added slides into the strip, rather than appearing at its end in
   * one frame: the button that adds one moves along to where it now stands,
   * and the new day is uncovered behind it from its left edge as it goes,
   * over the 250ms on the curve the chosen day's pill moves on, so the day is
   * seen to be put on the end. Days added together, the trip made longer,
   * come in together. Only a day that was not there before moves: the strip
   * as it is first drawn is drawn at once, and so is a reader who has asked
   * for less motion.
   */
  useLayoutEffect(() => {
    const before = drawn.current;
    if (before === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const added = days.flatMap((day, index) => (before.ids.has(day.id) ? [] : [index]));
    if (added.length === 0) {
      return;
    }
    const uncover: Keyframe[] = [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }];
    // The day's words drawn again in paper over a phone's sliding card,
    // which come in with the card they are drawn over.
    const inked = list.current?.querySelector(".day-slider-ink")?.children;
    for (const index of added) {
      tabs.current[index]?.animate(uncover, ARRIVAL);
      inked?.item(index)?.animate(uncover, ARRIVAL);
    }
    const button = addButton.current;
    const at = button?.offsetLeft ?? null;
    if (button !== null && at !== null && before.addAt !== null && at !== before.addAt) {
      button.animate(
        [{ transform: `translateX(${String(before.addAt - at)}px)` }, { transform: "none" }],
        ARRIVAL,
      );
    }
  }, [days]);

  /** Where the strip stands once drawn, for the next day added to slide in from. */
  useLayoutEffect(() => {
    drawn.current = {
      ids: new Set(days.map((day) => day.id)),
      addAt: addButton.current?.offsetLeft ?? null,
    };
  });

  /**
   * The day a moving pill is aimed at is brought into the strip, by the least
   * it can move, as a card the map points at is brought into the day: a day
   * marked past the strip's edge is a day nobody sees marked.
   *
   * Once nothing is aimed at, the strip goes back to where the reader had it,
   * since pointing at a pill should leave nothing behind, and the open day
   * would otherwise be left scrolled out of sight. After a moment rather than
   * at once, so a pointer going along the row of pills, which leaves one a
   * moment before it reaches the next, does not throw the strip back and
   * forth between them.
   */
  const home = useRef<number | null>(null);
  useEffect(() => {
    const strip = list.current?.parentElement;
    if (strip === null || strip === undefined) {
      return undefined;
    }
    if (movingTo !== null) {
      home.current ??= strip.scrollLeft;
      tabs.current[movingTo]?.scrollIntoView({ block: "nearest", inline: "nearest" });
      return undefined;
    }
    const back = home.current;
    if (back === null) {
      return undefined;
    }
    const timer = setTimeout(() => {
      strip.scrollLeft = back;
      home.current = null;
    }, BACK_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [movingTo]);

  /** The day slide running, so only the latest one tidies up after itself. */
  const sliding = useRef<ViewTransition | null>(null);

  /**
   * A day chosen, and the day under the strip, or beside the map on a desk,
   * slid across to it (see day-slide.css): out on one side as the day chosen
   * comes in on the other, the way the strip's pill or card goes, a later
   * day from the right and an earlier from the left, where the browser has
   * view transitions and the reader has not asked for less motion, and at
   * once otherwise.
   */
  const choose = (index: number): void => {
    if (index === selectedIndex || !canSlideDays()) {
      onSelect(index);
      return;
    }
    slideDay(
      index > selectedIndex ? "day-on" : "day-back",
      () => {
        onSelect(index);
      },
      sliding,
    );
  };

  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const last = days.length - 1;
    let next: number | null = null;

    if (event.key === "ArrowRight") {
      next = index === last ? 0 : index + 1;
    } else if (event.key === "ArrowLeft") {
      next = index === 0 ? last : index - 1;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = last;
    }

    if (next === null) {
      return;
    }
    event.preventDefault();
    choose(next);
    tabs.current[next]?.focus();
  };

  return (
    <div ref={root}>
      {/* The strip scrolls, and the button rides at the end of it, after the
          last day. It is a sibling of the tab list rather than inside it: a
          tab list holds tabs, and a button among them is announced as one. */}
      {/* The strip clips whatever leaves it, which is what keeps a sideways
          scroller from growing a bar downwards, so the room a focus ring
          needs outside a tab or the button is kept inside the strip: the
          ring is two pixels drawn two pixels out, and there are four above
          and at either side. Whoever puts the strip on a page takes the four
          above off the space over it, and the strip reaches four out into the
          room at either side of it, so the pills sit where they would have
          anyway and the line under them runs exactly as far as they do. The
          same four are the strip's scroll padding, so a tab the keyboard
          scrolls to stops that far short of the edge, not against it with
          its ring cut off.

          Below, seven: the same four, and under them the line the strip
          draws as its scrollbar once a trip is long enough, which sits just
          under the pills as their edge and clear of any ring. The room is
          there whether or not the line is, so the card round the strip sits
          as close under it either way. Eight between the last day and the
          button that adds one.

          On a phone the strip runs out to the window's edges, scrolling the
          days under them rather than cutting them off at the page's gutter,
          with the page's twenty at either end of the row, so the first card
          stands under the trip's name. The cards are six apart, all as tall
          as the tallest. */}
      <div
        ref={watchStrip}
        className="day-tabs scroll-line scroll-shy -mx-[4px] flex scroll-px-[4px] items-center gap-2 px-[4px] pt-[4px] pb-[7px] max-lg:-mx-5 max-lg:scroll-px-5 max-lg:gap-[6px] max-lg:px-5 max-lg:pb-1"
      >
        <div
          ref={list}
          role="tablist"
          aria-label="Days of this trip"
          className="group/days relative flex shrink-0 items-center gap-1 max-lg:items-stretch max-lg:gap-[6px]"
        >
          {/* The chosen day's pill, one for the strip rather than one per
              tab, so choosing a day slides it there instead of one pill
              going out and another coming on. Raised paper under a
              floating control's shadow, the way the trip's own row is
              drawn above it, so the day is marked by what it stands on
              and its words and dot are the ones every other day has. */}
          <span aria-hidden="true" className={`day-pill h-11 rounded-pill ${RAISED}`} />
          {/* A phone's chosen day, one card for the strip slid to the day
              chosen, over the cards rather than under them (see
              day-tabs.css). */}
          <span aria-hidden="true" className="day-slider rounded-panel bg-terracotta-800" />
          {days.map((day, index) => {
            const selected = index === selectedIndex;
            /**
             * Sage, the second voice. Being chosen changes only what a day
             * stands on, so a day that is both keeps its sage words on the
             * chosen day's pill, and a screen reader is told both.
             */
            const isToday = day.date === today;
            /** A carried stop can go to any day but the one it is on, which is the open one. */
            const takes = dayDrop.carrying && !selected;
            const over = takes && dayDrop.overDay === index;
            /**
             * A carried day can go onto any day but itself, the open one
             * included, and changes places with the one under the pointer.
             */
            const carried = lifted !== null && lifted.index === index;
            const swapsWith = lifted !== null && !carried;
            const swapOver = lifted !== null && !carried && lifted.over === index;
            /**
             * The day a moving pill in the place sheet is aimed at: drawn as
             * it is under the pointer, and ringed. Not while a stop or a day
             * is being carried, which has the strip to itself.
             */
            const aimed = movingTo === index && !dayDrop.carrying && lifted === null;
            /** A day's words on a desk, the same whether or not it is the one chosen. */
            const words = isToday
              ? "lg:text-sage-800"
              : aimed
                ? "lg:text-ink"
                : "lg:text-ink-muted lg:hover:text-ink";
            return (
              <button
                key={day.id}
                ref={(node) => {
                  tabs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`day-tab-${day.id}`}
                aria-selected={selected}
                aria-controls={`day-panel-${day.id}`}
                tabIndex={selected ? 0 : -1}
                title={movable ? SWAP_HINT : undefined}
                data-day-drop={takes ? index : undefined}
                {...carry.handlers(index)}
                // A press that carried the day somewhere chose nothing.
                onClick={(event) => {
                  if (!carry.carriedClick(event)) {
                    choose(index);
                  }
                }}
                onKeyDown={(event) => {
                  move(event, index);
                }}
                onDragOver={(event) => {
                  if (!takes) {
                    return;
                  }
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (!over) {
                    dayDrop.setOverDay(index);
                  }
                }}
                // Leaving the day for one of its own words is not leaving it.
                onDragLeave={(event) => {
                  const into = event.relatedTarget;
                  if (over && !(into instanceof Node && event.currentTarget.contains(into))) {
                    dayDrop.setOverDay(null);
                  }
                }}
                onDrop={(event) => {
                  if (!takes) {
                    return;
                  }
                  event.preventDefault();
                  dayDrop.dropOnDay(index);
                }}
                // Under the pointer a day that is not chosen takes the step
                // every control on paper takes, paper-sunken, and its words
                // go to ink. The chosen day paints the pill itself until the
                // strip's own pill has been laid under it. All of it on a desk:
                // on a phone what changes is the day's card. A day being
                // carried is drawn over the page wherever it is taken, and its
                // place here stays empty, on a desk with the chosen day's pill
                // still in it if it is the chosen day, and on a phone as its
                // own card with nothing on it.
                className={`${TAB} ${movable ? HOLDABLE : ""} ${words} ${dayCard(selected, isToday)} ${
                  carried
                    ? LEFT_BEHIND
                    : selected
                      ? `${RAISED_ON_A_DESK} lg:group-data-[placed]/days:bg-transparent lg:group-data-[placed]/days:shadow-none lg:group-data-[placed]/days:ring-0`
                      : isToday
                        ? aimed
                          ? "lg:bg-sage-200"
                          : "lg:bg-sage-100 lg:hover:bg-sage-200"
                        : aimed
                          ? "lg:bg-paper-sunken"
                          : "lg:hover:bg-paper-sunken"
                } ${over || swapOver ? OVER : takes || swapsWith ? OFFERED : aimed ? AIMED : ""}`}
              >
                {/* The tab draws the day's number and a short date, and a
                    reader who cannot see the strip hears the date in full and
                    what is on the day here instead. */}
                <span className="sr-only">
                  {`Day ${String(index + 1)}, ${formatDayDate(day.date)}, ${
                    day.city === null ? "" : `${day.city.name}, `
                  }${stopLine(day)}.${isToday ? " Today." : ""}`}
                </span>
                <DayFace day={day} index={index} />
              </button>
            );
          })}
          {/* The days' words again in paper, laid out as the cards are and
              cut to the sliding card, so whatever day it is over reads in
              paper on it as it goes. A day being carried leaves its place
              empty here too. */}
          <span aria-hidden="true" className="day-slider-ink gap-[6px] text-paper lg:hidden">
            {days.map((day, index) => (
              <span
                key={day.id}
                className={`${TAB} border-transparent ${lifted?.index === index ? "opacity-0" : ""}`}
              >
                <DayFace day={day} index={index} />
              </span>
            ))}
          </span>
        </div>

        {onAddDay === null ? null : (
          <button
            type="button"
            ref={addButton}
            // The day is added as it is pressed and the button slides along
            // after it, so the second press of a double press is never taken
            // for a second day.
            onClick={(event) => {
              if (event.detail < 2) {
                add();
              }
            }}
            title="Add a day"
            aria-label="Add a day to the end of this trip"
            // Shorter than a tab and centred on the row. As tall as the pills
            // it read as heavier than any of them: a circle fills its height
            // where a word in a pill does not, and a dashed ring is louder
            // than a filled one. Smaller, it is what it is, the way to one
            // more day rather than a day. The glyph in the ink the days'
            // words are in, since the ring already says it is only an offer.
            // Under the pointer the dash takes the whole accent, as every
            // dashed control's does, over the same sunken paper a day takes.
            // On a phone it is a finger's 44 across, centred on the cards and
            // as far from the last as they are from each other: the next day,
            // not drawn yet.
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-pill border-[1.5px] border-dashed border-rule-strong text-ink-muted hover:border-terracotta hover:bg-paper-sunken hover:text-terracotta-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta max-lg:h-11 max-lg:w-11 ${FINGER_ROOM}`}
          >
            <PlusIcon size={15} strokeWidth={2.75} />
          </button>
        )}
      </div>

      {/* A stop this strip was asked to take is refused here too, where it was
          let go: it goes back to a day that may be longer than the window. */}
      <Unfolding value={error ?? addRefusal.words ?? dayDrop.refused}>
        {(words) => (
          <Notice role="alert" className="mb-[7px]">
            {words}
          </Notice>
        )}
      </Unfolding>

      {lifted === null || carriedDay === undefined ? null : (
        <CarriedDay
          day={carriedDay}
          index={lifted.index}
          selected={lifted.index === selectedIndex}
          isToday={carriedDay.date === today}
          at={lifted.at}
        />
      )}
    </div>
  );
}
