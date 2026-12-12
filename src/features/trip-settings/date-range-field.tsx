"use client";

import type { ReactNode, RefObject } from "react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { IsoDate } from "@/core/model/day";
import { addDays, isoDateAsUtc, parseIsoDate } from "@/core/time/zoned";
import { ArrowLeftIcon, ArrowRightIcon } from "@/ui/icons";
import "@/ui/drop-panel.css";
import { useOutsidePress } from "@/ui/use-outside-press";
import { phoneSheetsSlide } from "@/ui/use-phone-sheet";
import { formatDateRange } from "@/core/time/date-range";
import {
  DAYS_IN_WEEK,
  MONTH_AND_YEAR,
  READABLE,
  WEEKDAYS,
  firstOfMonth,
  gridStart,
  sameDayIn,
  shiftMonths,
  weeksIn,
} from "./month-grid";
import { EDGE_GAP, WEEK_ROW, weekRowFor } from "./calendar-fit";
import { canSlideMonths, monthInSight, slideMonths } from "./month-slide";

/** Two at once, so a trip that crosses the end of a month is one gesture. */
const MONTHS_SHOWN = 2;

/**
 * Tailwind's sm, from which the two months sit side by side under the field,
 * on a window at least 480px tall, which the panel needs under a field. Any
 * narrower and the months would stand one over the other, taller than a
 * phone's window; any shorter is a phone held sideways, which gets the sheet
 * a phone does.
 */
const WIDE = "(min-width: 40rem) and (min-height: 30rem)";

/** Six weeks, the most a month spans, so a phone's sheet is one height from month to month. */
const WEEKS_MOST = 6;

/** Matches the panel's own width class, for the edge test when it opens. */
const PANEL_WIDTH = 600;

const DAY_MONTH = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const DAY_MONTH_YEAR = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** The pill at either size: its shape, its words, and the ring the keyboard puts round it. */
const PILL =
  "flex w-full items-center rounded-pill border text-left text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/** The pill on the trip's name row, before that size's own colours over it. */
const TRIGGER = `${PILL} border-rule bg-paper-raised hover:border-rule-strong`;

/**
 * Two homes, two shapes of the same control.
 *
 * On the starter page it is one of the stacked questions, and it answers with
 * both ends of the trip written out in full, each under its own name with an
 * arrow between them, because a person opening a trip is being asked two
 * things and should see both answers. On the trip's own name row it is one
 * control among several on a 34px line: no label and no box. The dates sit
 * beside the trip's name as a fact about it, and a row that reads "Hanoi, five
 * days 10 - 15 Sept Change" spends its last word on the mechanism rather than
 * on the trip.
 *
 * Not on a phone, where the dates are written under the trip's name and set
 * on Edit trip's page, from the trip's menu, on a calendar of its own.
 *
 * Neither home shows the word that opens it. The word is still there for
 * anybody who cannot see the pill light up under the pointer.
 *
 * The starter page's numbers are those of the fields beside it, from
 * field-styles, rather than the type scale that governs the planner. DESIGN.md
 * says as much: it owns src/app/t, src/features and src/ui, and the marketing
 * page answers to the skill instead. So do its colours, those of the city
 * field above it as the front page was drawn on 30 September 2026: the raised
 * paper inside a hairline that darkens under the pointer, and an arrow in the
 * faint ink.
 *
 * Each size carries the whole of its pill, the shape and its own colours, so
 * no colour of one size is laid over another's for the stylesheet's order to
 * settle.
 */
const SIZES = {
  inline: {
    trigger: `${TRIGGER} w-auto rounded-pill border-transparent bg-transparent px-2 py-[5px] text-small/none font-semibold text-ink-muted hover:border-transparent hover:bg-terracotta-100 hover:text-terracotta-700`,
    change: "sr-only",
    stack: "shrink-0 max-lg:hidden",
    // The face the calendar's months and days are set in: the planner's
    // display face, as its other numbers are.
    face: "font-display",
  },
  large: {
    // The city field's pill, as tall as its two lines and the room round them.
    trigger: `${TRIGGER} gap-2 px-5 py-[14px]`,
    change: "sr-only",
    // The container the day's format is measured against. Not the pill itself:
    // a button cannot be a size container, and the wrapper is exactly as wide.
    stack: "@container flex flex-col",
    // The display face, as the planner's calendar has it, and as the starter
    // page's headline and button are set.
    face: "font-display",
  },
} as const;

const STEP =
  "grid shrink-0 place-items-center rounded-pill text-terracotta-700 hover:bg-terracotta-100 hover:text-terracotta-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/**
 * How big the steps between months and the days are drawn: for a pointer
 * under the field, and for a finger on a phone's sheet, where a day is as
 * wide as its column allows up to 44px and as tall as it is wide. Under the
 * field a week is 36px, or the --week the calendar is fitted to the window
 * at, and a day 4px less.
 */
const TARGETS = {
  desk: {
    step: "h-[30px] w-[30px]",
    glyph: 20,
    week: "h-[var(--week,36px)]",
    day: "size-[calc(var(--week,36px)-4px)]",
  },
  phone: { step: "h-11 w-11", glyph: 22, week: "h-12", day: "aspect-square w-full max-w-11" },
} as const;

function watchWidth(onChange: () => void): () => void {
  const wide = window.matchMedia(WIDE);
  wide.addEventListener("change", onChange);
  return () => {
    wide.removeEventListener("change", onChange);
  };
}

interface DateRangeFieldProps {
  readonly id: string;
  /**
   * Submitted with the form, where the form is what saves the dates. The
   * visible control is a button, not these. Left out where the dates are
   * saved some other way, and the form has no use for them.
   */
  readonly startName?: string;
  readonly endName?: string;
  readonly label: string;
  readonly start: IsoDate;
  readonly end: IsoDate;
  /**
   * The day that gets the ring: today on the reader's own clock, or null
   * while the browser has not yet said, when no day is ringed. Read off the
   * browser's clock in UTC, as it once was, this was yesterday every morning
   * in Adelaide; it is read in the browser's own zone now, the same way the
   * day tabs read it, so the two always agree.
   */
  readonly today: IsoDate | null;
  /** Earliest day that may be chosen. Days before it are shown but not offered. */
  readonly min?: IsoDate;
  /** The longest a trip may run, counting both ends. */
  readonly maxSpanDays?: number;
  readonly onChange: (range: { start: IsoDate; end: IsoDate }) => void;
  /** Sits under the months, inside the panel. Where the save button lives. */
  readonly footer?: ReactNode;
  /**
   * Called whenever the panel closes. Choosing days does not commit anything,
   * so this is the caller's chance to put back what was there.
   */
  readonly onClose?: () => void;
  /**
   * Enter on the day that has just ended the dates, where pressing that day
   * again would begin them over from it: the caller's save, as the button in
   * its footer. Without one, Enter there puts the calendar away, the dates
   * kept.
   */
  readonly onConfirm?: () => void;
  /**
   * Filled with the way to put the calendar away, for a caller that does so
   * once the dates it drew are saved.
   */
  readonly closeRef?: RefObject<(() => void) | null>;
  /** Which of its two homes this one is in. See SIZES above. */
  readonly size?: keyof typeof SIZES;
  /**
   * Said under the pointer while the panel is shut, for a field whose dates
   * do not say on their own that pressing them changes them: the trip's row,
   * where the dates sit beside its name as plain words. None while it is
   * open, over the calendar it opened.
   */
  readonly hint?: string;
}

/**
 * One end of the trip as the starter page's field writes it: its name over the
 * day.
 *
 * The day is written as fully as the pill has room for, which is a question
 * about the pill and not about the window: the card it sits in is a column of
 * a grid that folds, so a wide window can still hand it a narrow card. The
 * weekday goes first, then the year, and the pill measures itself to decide.
 *
 * A day not known yet is a blank line at the same height, so the pill is the
 * same size with it and without it.
 */
function End({ name, date }: { readonly name: string; readonly date: IsoDate | null }) {
  const day = date === null ? null : isoDateAsUtc(date);
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
      <span className="text-[13px] leading-none font-semibold text-ink-muted">{name}</span>
      <span className="truncate text-[14px] leading-[1.2] tabular-nums">
        {day === null ? (
          // Written as its escape because it is invisible: a space that does
          // not collapse, so the empty line keeps the height of a day.
          <span className="invisible">{"\u00a0"}</span>
        ) : (
          <>
            {/* The steps are where each longer form stops fitting the widest
                day it can be asked to show, measured rather than guessed. */}
            <span className="hidden @min-[336px]:inline">{READABLE.format(day)}</span>
            <span className="hidden @min-[260px]:inline @min-[336px]:hidden">
              {DAY_MONTH_YEAR.format(day)}
            </span>
            <span className="@min-[260px]:hidden">{DAY_MONTH.format(day)}</span>
          </>
        )}
      </span>
    </span>
  );
}

/**
 * The starter page's field before the browser has said what today is, which
 * is the day a trip opens on and the earliest the calendar offers. The page is
 * built once and served to every zone as it is, so only the browser can know.
 *
 * Drawn exactly as the field is, the pill, both names and the arrow between
 * them, with the two days blank until they are known, so nothing on the page
 * moves when they arrive a moment after it has loaded. Not open to a press
 * yet, since there is no month to show.
 */
export function DateRangeWaiting({ id, label }: { readonly id: string; readonly label: string }) {
  const dressed = SIZES.large;
  return (
    <div className={`relative ${dressed.stack}`}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <button id={id} type="button" disabled aria-busy="true" className={dressed.trigger}>
        <End name="First day" date={null} />
        <ArrowRightIcon size={18} strokeWidth={1.75} className="shrink-0 text-ink-faint" />
        <End name="Last day" date={null} />
        <span className={dressed.change}>Change</span>
      </button>
    </div>
  );
}

interface CalendarFrameProps {
  readonly wide: boolean;
  readonly label: string;
  /** Where the panel under the field starts, from the field's left edge. */
  readonly shift: number;
  /** The panel under the field, measured as it opens to fit it to the window. */
  readonly frame: RefObject<HTMLDivElement | null>;
  readonly onClose: () => void;
  /**
   * Put away and on its way: a phone's sheet back down the window, or a
   * desk's panel lifting away under the field.
   */
  readonly leaving: boolean;
  /** Told once it has gone: a phone's sheet out of the window, a desk's panel lifted away. */
  readonly onGone: () => void;
  readonly children: ReactNode;
}

/**
 * Where the calendar is drawn. On a wide window, under the field, centred on
 * it and kept inside the window, its foot included: it ends at least 16px
 * over the window's foot, its weeks drawn shorter to fit, and where even that
 * is too tall it is cut there and its weeks scroll inside it, under the line
 * with the steps (see calendar-fit.ts). It drops open from under the field and
 * lifts back away as it is put away, from its middle, as every panel under a
 * control does (see drop-panel.css). On a phone, a sheet fixed to the foot
 * of the window over the page dimmed, put at the root of the document: the
 * field is a size container, and a container is what anything fixed inside
 * it is fixed to, so in the field the sheet would have hung off the field
 * instead.
 *
 * The sheet is the whole width of a phone held upright and no wider than
 * 480px on one held sideways, centred. Too short for its month, as a phone
 * held sideways is, it scrolls inside itself, and the line with the steps
 * stays at its top. It rises from under the window's foot as it opens and
 * goes back down as it is put away, the dimming coming and going with it, as
 * every sheet up from a phone's foot does (see phone-sheet.css); on its way
 * down nothing on it answers.
 */
function CalendarFrame({
  wide,
  label,
  shift,
  frame,
  onClose,
  leaving,
  onGone,
  children,
}: CalendarFrameProps) {
  if (wide) {
    // No room over the line with the steps: it carries its own, so whatever
    // scrolls under it goes out of sight under its ground.
    return (
      <div
        ref={frame}
        role="dialog"
        aria-label={label}
        // On its way up nothing in it answers.
        inert={leaving}
        onAnimationEnd={(event) => {
          // Its own lifting away, the last of its going to end, not the
          // months sliding inside it.
          if (
            leaving &&
            event.target === event.currentTarget &&
            event.animationName === "drop-panel-lift-out"
          ) {
            onGone();
          }
        }}
        style={{ left: shift }}
        className={`scroll-quiet absolute top-full z-30 mt-3 max-h-[var(--calendar-room,none)] w-[min(600px,calc(100vw-2rem))] origin-top overflow-y-auto overscroll-contain rounded-card border border-rule bg-paper-raised px-5 pb-2 shadow-md [--drop-panel-scale:0.98] ${
          leaving ? "drop-panel-leaving" : "drop-panel-arriving"
        }`}
      >
        {children}
      </div>
    );
  }
  return createPortal(
    <div className="fixed inset-0 z-50">
      {/* The page behind, dimmed, and putting the sheet away when pressed. */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 touch-none bg-ink/32 ${leaving ? "phone-dim-leaving" : "phone-dim-arriving"}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        inert={leaving}
        onAnimationEnd={(event) => {
          // Only its own going, not something moving inside it.
          if (leaving && event.target === event.currentTarget) {
            onGone();
          }
        }}
        onKeyDown={(event) => {
          // The days answer Escape themselves; this is for the steps over them.
          if (event.key === "Escape" && !event.defaultPrevented) {
            event.preventDefault();
            onClose();
          }
        }}
        // The shadow cast upwards in the accent's darkest brown, and 24px at
        // the foot as every sheet up from a phone's foot keeps, or room for
        // a phone's own edge where that is more. No padding over
        // the handle: the line held at the top holds to the padding's inner
        // edge, and anything scrolled past would show through above it.
        className={`absolute inset-x-0 bottom-0 mx-auto flex max-h-[85dvh] w-full max-w-[480px] flex-col overflow-y-auto overscroll-contain rounded-t-[28px] bg-paper-raised px-5 pb-[max(24px,env(safe-area-inset-bottom))] shadow-[0_-12px_32px_color-mix(in_srgb,var(--color-terracotta-900)_18%,transparent)] ${leaving ? "phone-sheet-leaving" : "phone-sheet-arriving"}`}
      >
        <span aria-hidden="true" className="mt-3 mb-4 h-[5px] w-10 flex-none self-center rounded-pill bg-ink/18" />
        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Both ends of a trip, chosen from one calendar.
 *
 * Two months at once, and the two ends picked in one gesture: the first click
 * sets where the trip begins, the second where it ends, and the days between
 * fill in as the pointer moves. Two separate fields asked the same question
 * twice and made the answers argue, because each had to be bounded by the other
 * and neither could be moved past it. A range has no such problem: clicking
 * before the day already chosen simply starts again there, which is what
 * somebody who has changed their mind is doing anyway.
 *
 * The line over the months says which of the two clicks comes next, and the
 * field above follows the calendar as it is drawn on, so the first click is
 * seen to land before the second is asked for.
 *
 * The browser's own date picker is drawn by the browser and cannot be reached
 * with CSS, so on a page meant to read like a printed guide it arrives as a
 * blue system panel. This is the same control in the palette from DESIGN.md.
 *
 * The months are stepped by the arrows at either end of that line rather than
 * by buttons naming the month they go to, which is what a calendar of two
 * months has room for. Each carries the month it moves to as its label, so
 * nothing here is an icon on its own.
 *
 * On a window too narrow for the two months side by side, or too short for
 * them under the field, it does not open there, where it ran off the foot of
 * a phone's window, held either way up. It comes up
 * from the foot of the window as a sheet fixed there, over the page dimmed,
 * one month at a time and every day and step a finger's size; a press on the
 * dimmed page puts it away, as Escape does.
 */
export function DateRangeField({
  id,
  startName,
  endName,
  label,
  start,
  end,
  today,
  min,
  maxSpanDays,
  onChange,
  footer,
  onClose,
  onConfirm,
  closeRef,
  size = "inline",
  hint,
}: DateRangeFieldProps) {
  const dressed = SIZES[size];
  /**
   * Whether the calendar opens under the field, two months side by side, or
   * as a phone's sheet, one month at a time. Taken as wide on the server,
   * which cannot know; the calendar only ever opens in the browser.
   */
  const wide = useSyncExternalStore(
    watchWidth,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
  const monthsShown = wide ? MONTHS_SHOWN : 1;
  const targets = wide ? TARGETS.desk : TARGETS.phone;
  const [open, setOpen] = useState(false);
  /**
   * A phone's sheet put away and on its way back down the window, drawn as it
   * was until it is out of it. The field says it is shut from the moment it
   * is put away.
   */
  const [leaving, setLeaving] = useState(false);
  const up = open && !leaving;
  /** The left of the two months on show. */
  const [leftMonth, setLeftMonth] = useState<IsoDate>(firstOfMonth(start));
  /**
   * Where a range being drawn began, or null when the one on show is settled.
   * While this is set the panel is answering "and when do you come back".
   */
  const [drawingFrom, setDrawingFrom] = useState<IsoDate | null>(null);
  /** What the pointer is over, so the days between fill in before the click. */
  const [previewing, setPreviewing] = useState<IsoDate | null>(null);
  const [focused, setFocused] = useState<IsoDate>(start);
  /**
   * Where the panel's left edge goes, in pixels from the field's own. The
   * panel is centred on the field, which it is wider than on the starter page
   * and much wider than in the planner, so its middle rather than either edge
   * is what it shares with the thing that opened it. Centred like that it can
   * open off the side of the window, so it is walked back until it fits, and
   * on a window narrower than the panel that means the window's own margin
   * rather than anything about the field.
   */
  const [shift, setShift] = useState(0);

  const container = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const grid = useRef<HTMLDivElement | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  /** The latest slide of the months, which alone clears the root once it is done. */
  const monthSlide = useRef<ViewTransition | null>(null);
  /**
   * The day the last press ended the dates on, which Enter confirms them
   * from. Let go of as a press begins them again or the keys move off it.
   */
  const justEnded = useRef<IsoDate | null>(null);

  // The roving focus follows the arrow keys, so the focused cell has to be the
  // one the browser is actually on.
  useEffect(() => {
    if (!open) {
      return;
    }
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [open, focused]);

  const months = Array.from({ length: monthsShown }, (_unused, at) =>
    shiftMonths(leftMonth, at),
  );
  const afterShown = shiftMonths(leftMonth, monthsShown);
  /**
   * As many rows as the taller of the two months needs. Both are drawn to the
   * same count so their weeks line up, and no more, so nothing hangs empty
   * under a pair that fits in five. A phone's sheet always has six, so it is
   * one height and its arrows stay where the finger left them.
   */
  const weeksShown = wide ? Math.max(...months.map(weeksIn)) : WEEKS_MOST;

  /**
   * The calendar under the field fitted to the room between the field and
   * the window's foot, as it opens and before it is painted: measured at its
   * own size, then told how tall a week is and how tall it may be, in --week
   * and --calendar-room. Told to the stylesheet rather than held as state, as
   * the day tabs' pill is, so it is painted once, at the size it is fitted
   * to. See calendar-fit.ts.
   */
  useLayoutEffect(() => {
    const panel = frame.current;
    const field = container.current;
    const firstMonth = panel?.querySelector('[role="grid"]');
    if (
      !open ||
      !wide ||
      panel === null ||
      field === null ||
      firstMonth === null ||
      firstMonth === undefined
    ) {
      return;
    }
    // Where it is laid out rather than where it is drawn: on a desk it is
    // still dropping into place as it is measured, higher and smaller than it
    // will stand, and a box read off the drawing would fit it to that.
    const top = field.getBoundingClientRect().top + panel.offsetTop;
    const room = Math.floor(window.innerHeight - EDGE_GAP - top);
    // The rows of a month are its weeks and, first, the names of its days.
    const weeks = firstMonth.querySelectorAll(':scope > [role="row"]').length - 1;
    const week = weekRowFor(room, panel.offsetHeight - weeks * WEEK_ROW, WEEKS_MOST);
    panel.style.setProperty("--week", `${String(week)}px`);
    panel.style.setProperty("--calendar-room", `${String(room)}px`);
  }, [open, wide]);

  /**
   * What the grid paints, and what the field above reads while it is open.
   * While a range is being drawn that is the day it began on and wherever the
   * pointer has reached; otherwise it is the trip as it stands.
   */
  const shownStart = drawingFrom ?? start;
  const shownEnd =
    drawingFrom === null
      ? end
      : previewing !== null && previewing > drawingFrom
        ? previewing
        : drawingFrom;

  /** While drawing, no day past the longest a trip may run is offered. */
  const furthest =
    drawingFrom === null || maxSpanDays === undefined
      ? undefined
      : addDays(drawingFrom, maxSpanDays - 1);

  /**
   * The one day Tab stops at: the day the keys are on while it is on show and
   * may be chosen, else the first on show that may. The arrows over the months
   * step them without the keys, and a grid with no day to stop at is one Tab
   * walks straight past. Null when nothing on show may be chosen.
   */
  const stop = ((): IsoDate | null => {
    const offered = (date: IsoDate): boolean =>
      (min === undefined || date >= min) && (furthest === undefined || date <= furthest);
    if (focused >= leftMonth && focused < afterShown && offered(focused)) {
      return focused;
    }
    const earliest = min !== undefined && min > leftMonth ? min : leftMonth;
    return earliest < afterShown && offered(earliest) ? earliest : null;
  })();

  /** Taken down, and a range half drawn on it let go of. */
  const putAway = (): void => {
    setOpen(false);
    setLeaving(false);
    setDrawingFrom(null);
    onClose?.();
  };

  /**
   * Put away. The panel under the field lifts away first and is taken down
   * once it has gone, and a phone's sheet goes back down the window first and
   * is taken down once it is out of it.
   */
  const dismiss = (): void => {
    if (wide || phoneSheetsSlide()) {
      setLeaving(true);
    } else {
      putAway();
    }
  };

  /** Put away from inside it or from the field, the keyboard going back to the field. */
  const close = (): void => {
    dismiss();
    trigger.current?.focus();
  };

  // Handed to a caller that puts the calendar away once its dates are saved.
  useEffect(() => {
    if (closeRef !== undefined) {
      closeRef.current = close;
    }
  });

  // The calendar under the field goes at a press anywhere outside it, the
  // focus staying wherever the press put it. A phone's sheet stands at the
  // root of the document, outside the field, where a press inside it would
  // read as one outside; the dimmed page around it puts it away instead.
  useOutsidePress(container, up && wide, dismiss);

  const choose = (date: IsoDate): void => {
    // The keys go on from the day pressed in every browser, Enter included:
    // Safari, and Firefox on a Mac, leave a pressed button without the focus.
    setFocused(date);
    if (drawingFrom === null || date < drawingFrom) {
      // Nothing drawn yet, or a click before where this one began, which is
      // somebody starting again rather than choosing an end before a start.
      justEnded.current = null;
      setDrawingFrom(date);
      setPreviewing(null);
      return;
    }
    justEnded.current = date;
    onChange({ start: drawingFrom, end: date });
    setDrawingFrom(null);
    setPreviewing(null);
  };

  /**
   * The months on show moved along by one, and whatever goes with them, as a
   * slide under the field on a desk and across a phone's sheet (see
   * month-slide.css), however they were moved: by a step, by Page Up or Page
   * Down, or by the keys walking a day off either end. A phone's month partly
   * scrolled under the steps changes at once, since its picture would be
   * drawn over them. Moved from where they are when the change lands rather
   * than from where they were when it was asked for: a slide lands a frame
   * after it is asked for, and a second press can come before it has.
   */
  const stepMonths = (by: 1 | -1, alongWith?: () => void): void => {
    const change = (): void => {
      setLeftMonth((left) => shiftMonths(left, by));
      alongWith?.();
    };
    const shown = grid.current;
    if (!canSlideMonths() || (!wide && (shown === null || !monthInSight(shown)))) {
      change();
      return;
    }
    slideMonths(by > 0 ? "month-on" : "month-back", change, monthSlide);
  };

  /**
   * Keeps the focused day on show, stepping the months when it walks off. A
   * day is at most a week from the one before it, so a day walking off goes
   * into the month just before the left one or just after the right one.
   */
  const moveFocus = (date: IsoDate): void => {
    if (date < leftMonth) {
      stepMonths(-1, () => {
        setFocused(date);
      });
    } else if (date >= afterShown) {
      stepMonths(1, () => {
        setFocused(date);
      });
    } else {
      setFocused(date);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Enter") {
      const day = event.target instanceof HTMLElement ? event.target.dataset.date : undefined;
      if (day !== undefined && day === justEnded.current && drawingFrom === null && day === end) {
        // Kept from pressing the day, and confirmed once however long it is held.
        event.preventDefault();
        if (!event.repeat) {
          if (onConfirm === undefined) {
            close();
          } else {
            onConfirm();
          }
        }
      }
      return;
    }
    const steps: Readonly<Record<string, number>> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -DAYS_IN_WEEK,
      ArrowDown: DAYS_IN_WEEK,
    };
    const step = steps[event.key];

    if (step !== undefined) {
      event.preventDefault();
      justEnded.current = null;
      moveFocus(addDays(stop ?? focused, step));
      return;
    }
    if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      // The day the keys are on goes with the months, to the same date a
      // month along, so it stays on show and the focus is never left on a
      // day that has gone from the grid.
      const delta = event.key === "PageUp" ? -1 : 1;
      const day = sameDayIn(stop ?? focused, delta);
      justEnded.current = null;
      stepMonths(delta, () => {
        setFocused(day);
      });
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  const before = shiftMonths(leftMonth, -1);
  const after = shiftMonths(leftMonth, monthsShown);

  return (
    <div className={`relative ${dressed.stack}`} ref={container}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      {startName === undefined ? null : <input type="hidden" name={startName} value={start} />}
      {endName === undefined ? null : <input type="hidden" name={endName} value={end} />}

      <button
        id={id}
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={up}
        title={up ? undefined : hint}
        onClick={() => {
          if (up) {
            close();
            return;
          }
          const box = trigger.current?.getBoundingClientRect();
          if (box !== undefined) {
            const width = Math.min(PANEL_WIDTH, window.innerWidth - 2 * EDGE_GAP);
            const centred = box.left + box.width / 2 - width / 2;
            const furthestLeft = window.innerWidth - EDGE_GAP - width;
            setShift(Math.max(EDGE_GAP, Math.min(centred, furthestLeft)) - box.left);
          }
          setLeftMonth(firstOfMonth(start));
          setFocused(start);
          setDrawingFrom(null);
          setLeaving(false);
          setOpen(true);
        }}
        className={dressed.trigger}
      >
        {size === "large" ? (
          <>
            <End name="First day" date={up ? shownStart : start} />
            <ArrowRightIcon size={18} strokeWidth={1.75} className="shrink-0 text-ink-faint" />
            <End name="Last day" date={up ? shownEnd : end} />
          </>
        ) : (
          <span className="truncate tabular-nums">{formatDateRange(start, end)}</span>
        )}
        <span className={dressed.change}>{up ? "Close" : "Change"}</span>
      </button>

      {open ? (
        <CalendarFrame
          wide={wide}
          label={`Choose the ${label.toLowerCase()}`}
          shift={shift}
          frame={frame}
          onClose={close}
          leaving={leaving}
          onGone={putAway}
        >
          {/* The line over the months: which click comes next, and a step of
              one month at either end of it. Held at the top of a calendar too
              short for its month, a phone's sheet or a desk's cut to the
              window, so the steps are there however far down the days have
              been scrolled. On a desk it carries the room over itself, so
              nothing scrolled under it shows above it. */}
          <div
            className={`sticky top-0 z-10 flex items-center justify-between gap-3 bg-paper-raised ${wide ? "pt-4" : ""}`}
          >
            <button
              type="button"
              aria-label={`Go to ${MONTH_AND_YEAR.format(isoDateAsUtc(before))}`}
              onClick={() => {
                stepMonths(-1);
              }}
              className={`${STEP} ${targets.step}`}
            >
              <ArrowLeftIcon size={targets.glyph} strokeWidth={1.75} />
            </button>
            <p aria-live="polite" className="text-body/none font-medium text-ink-muted">
              {drawingFrom === null ? "Choose the first day" : "Now choose the last day"}
            </p>
            <button
              type="button"
              aria-label={`Go to ${MONTH_AND_YEAR.format(isoDateAsUtc(after))}`}
              onClick={() => {
                stepMonths(1);
              }}
              className={`${STEP} ${targets.step}`}
            >
              <ArrowRightIcon size={targets.glyph} strokeWidth={1.75} />
            </button>
          </div>

          {/* The heading above says which click is next and not which day was
              clicked, so the day itself is read out here. */}
          <p aria-live="polite" className="sr-only">
            {drawingFrom === null
              ? `${READABLE.format(isoDateAsUtc(start))} to ${READABLE.format(isoDateAsUtc(end))}`
              : `${READABLE.format(isoDateAsUtc(drawingFrom))} chosen.`}
          </p>

          {/* The months, which slide along as a picture of their own (see
              month-slide.css), a desk's two by one month's width and a
              phone's one by its whole width: on the calendar's own paper, so
              on a desk the picture coming in covers the one going out where
              they meet. */}
          <div
            ref={grid}
            onKeyDown={onKeyDown}
            onMouseLeave={() => {
              setPreviewing(null);
            }}
            className={`mt-4 grid gap-x-6 gap-y-5 bg-paper-raised ${wide ? "calendar-months grid-cols-2" : "calendar-month"}`}
          >
            {months.map((month) => {
              const cells = Array.from(
                { length: weeksShown * DAYS_IN_WEEK },
                (_unused, index) => addDays(gridStart(month), index),
              );
              const shownMonth = parseIsoDate(month).month;

              return (
                <div key={month}>
                  <p className={`text-center ${dressed.face} text-place/none font-bold text-ink`}>
                    {MONTH_AND_YEAR.format(isoDateAsUtc(month))}
                  </p>

                  <div role="grid" aria-label={MONTH_AND_YEAR.format(isoDateAsUtc(month))} className="mt-3">
                    <div role="row" className="grid grid-cols-7">
                      {WEEKDAYS.map((weekday, index) => (
                        <span
                          key={index}
                          role="columnheader"
                          className="pb-1.5 text-center text-meta/none text-ink-muted"
                        >
                          <span aria-hidden="true">{weekday.short}</span>
                          <span className="sr-only">{weekday.full}</span>
                        </span>
                      ))}
                    </div>

                    {Array.from({ length: weeksShown }, (_unused, week) => (
                      <div role="row" key={week} className="grid grid-cols-7">
                        {cells
                          .slice(week * DAYS_IN_WEEK, week * DAYS_IN_WEEK + DAYS_IN_WEEK)
                          .map((date) => {
                            const thisMonth = parseIsoDate(date).month === shownMonth;
                            const tooEarly = min !== undefined && date < min;
                            const tooFar = furthest !== undefined && date > furthest;
                            const disabled = tooEarly || tooFar || !thisMonth;

                            const isStart = thisMonth && date === shownStart;
                            const isEnd = thisMonth && date === shownEnd;
                            /*
                             * The band runs under the two ends as well as
                             * between them, rounded off where it stops, so the
                             * chosen days and the days they enclose read as one
                             * selection rather than as two discs with a stripe
                             * of something else in between. A trip of one day
                             * has nothing to enclose and gets no band at all.
                             */
                            const banded =
                              thisMonth &&
                              shownEnd > shownStart &&
                              date >= shownStart &&
                              date <= shownEnd;

                            return (
                              <span
                                role="gridcell"
                                key={date}
                                aria-selected={isStart || isEnd}
                                className={[
                                  `grid ${targets.week} place-items-center`,
                                  banded ? "bg-terracotta-200/70" : "",
                                  banded && date === shownStart ? "rounded-l-pill" : "",
                                  banded && date === shownEnd ? "rounded-r-pill" : "",
                                ].join(" ")}
                              >
                                <button
                                  type="button"
                                  // Only on the month's own days. The same
                                  // date stands unseen at the edge of the
                                  // month beside it, and the focus looking it
                                  // up must find the one that can take it.
                                  data-date={thisMonth ? date : undefined}
                                  disabled={disabled}
                                  tabIndex={thisMonth && date === stop ? 0 : -1}
                                  aria-current={date === today ? "date" : undefined}
                                  onClick={() => {
                                    choose(date);
                                  }}
                                  onMouseEnter={() => {
                                    setPreviewing(date);
                                  }}
                                  className={[
                                    `grid ${targets.day} place-items-center rounded-pill border ${dressed.face} text-body/none font-bold tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta`,
                                    isStart || isEnd
                                      ? "border-terracotta bg-terracotta text-terracotta-900"
                                      : date === today
                                        ? "border-terracotta text-ink"
                                        : "border-transparent text-ink hover:bg-terracotta-200",
                                    !thisMonth
                                      ? "invisible"
                                      : tooEarly || tooFar
                                        ? "text-ink-faint"
                                        : "",
                                  ].join(" ")}
                                >
                                  <span aria-hidden="true">{parseIsoDate(date).day}</span>
                                  <span className="sr-only">
                                    {READABLE.format(isoDateAsUtc(date))}
                                    {date === today ? ", today" : ""}
                                  </span>
                                </button>
                              </span>
                            );
                          })}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* The panel's own bottom padding is slight, because the last row of
              days already carries room under its numerals. A button does not,
              so the footer brings its own. */}
          {footer === undefined || footer === null ? null : (
            <div className="mt-3 border-t border-rule pt-3 pb-3">{footer}</div>
          )}
        </CalendarFrame>
      ) : null}
    </div>
  );
}
