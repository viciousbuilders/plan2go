"use client";

import type { KeyboardEvent } from "react";
import { useEffect, useId, useRef, useState } from "react";
import type { IsoDate } from "@/core/model/day";
import { addDays, isoDateAsUtc, parseIsoDate } from "@/core/time/zoned";
import { ChevronLeftIcon, ChevronRightIcon } from "@/ui/icons";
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
import { canSlideMonths, monthInSight, slideMonths } from "./month-slide";

/** The trip's two ends as they are drawn: the last is null between the two presses. */
export interface DrawnRange {
  readonly start: IsoDate;
  readonly end: IsoDate | null;
}

interface MonthCalendarProps {
  /** What the days are for, at the head of the row the month is stepped on. */
  readonly label: string;
  readonly range: DrawnRange;
  /** The longest a trip may run, counting both ends. */
  readonly maxSpanDays: number;
  readonly onChange: (range: DrawnRange) => void;
  /**
   * Enter on the day that has just ended the dates: the page's own save, as
   * Enter in its name's field is, so dates drawn are saved from where they
   * were drawn.
   */
  readonly onConfirm: () => void;
}

/** A step to the month before or after, either side of its name: forty across, a finger's size. */
const STEP =
  "grid h-10 w-10 shrink-0 place-items-center rounded-pill text-ink hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/**
 * The trip's dates as a phone chooses them on Edit trip's page, the way
 * design 1b draws the start of a trip: one month at a time, stepped by the
 * arrows either side of its name on the row the label heads, and under that
 * row the month on raised paper inside a 1.5px hairline, the edge the name's
 * field has, since the sheet it is drawn on is raised paper too. A week to a
 * row, Monday first, every day a disc forty across in a cell forty two tall.
 *
 * Two presses draw the trip: the first sets where it begins and leaves the
 * end open, the second where it ends. A press before the first day, or once
 * both ends are set, begins again there, which is what somebody who has
 * changed their mind is doing anyway. The two ends are filled in the accent's
 * deepest brown with their day in paper, and the days from one to the other
 * stand on a band of the accent's lightest tint, rounded off where it stops.
 * A line over the month, outside its card, says which of the two presses
 * comes next, as it does over a desk's months. While the last day is being
 * chosen, the days past the longest a trip may run from the first are faint
 * and not offered, as on a desk's months too.
 *
 * The arrow keys walk the days, stepping the month when they walk off it, and
 * Page Up and Page Down step the month, taking the day to the same date in it.
 * The focus follows the keys and a press on a day, and nothing else: stepping
 * the month by its arrows leaves it on the arrow. However it is stepped, the
 * weeks slide across under the days of the week, a later month in from the
 * right and an earlier from the left (see month-slide.css).
 *
 * Enter on a day presses it, as Space does, but for the day that has just
 * ended the dates, where it saves them instead: pressed again, that day would
 * begin the trip over from itself and undo the end just drawn.
 */
export function MonthCalendar({
  label,
  range,
  maxSpanDays,
  onChange,
  onConfirm,
}: MonthCalendarProps) {
  const labelId = useId();
  /** The first of the month on show. */
  const [month, setMonth] = useState<IsoDate>(firstOfMonth(range.start));
  /** The day the keys are on. */
  const [focused, setFocused] = useState<IsoDate>(range.start);
  /**
   * Set as a key moves the day and let go of once the focus has followed it,
   * so the focus is only taken when the keys ask for it, and never by the
   * arrows either side of the month's name coming back to the day.
   */
  const steered = useRef(false);
  /**
   * The day the last press ended the dates on, which Enter saves from. Let go
   * of as the keys move off it or a press begins the trip again.
   */
  const justEnded = useRef<IsoDate | null>(null);
  const grid = useRef<HTMLDivElement | null>(null);
  /** The weeks, the part of the month that slides as it is stepped. */
  const slidingWeeks = useRef<HTMLDivElement | null>(null);
  /** The latest slide of the month, which alone clears the root once it is done. */
  const slide = useRef<ViewTransition | null>(null);

  const shown = parseIsoDate(month).month;
  /** The one day Tab stops at: the day the keys are on while it is on show, else the month's first. */
  const stop = firstOfMonth(focused) === month ? focused : month;

  useEffect(() => {
    if (!steered.current) {
      return;
    }
    steered.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [focused, month]);

  /**
   * The month on show stepped by one, and whatever goes with it, as a slide
   * of the weeks, however it was stepped. Stepped from where it is when the
   * change lands rather than from where it was when it was asked for: a
   * slide lands a frame after it is asked for, and a second press can come
   * before it has. At once with weeks partly scrolled out of the top of the
   * sheet, whose picture would be drawn over the page above it.
   */
  const stepMonth = (by: 1 | -1, alongWith?: () => void): void => {
    const change = (): void => {
      setMonth((now) => shiftMonths(now, by));
      alongWith?.();
    };
    const weekRows = slidingWeeks.current;
    if (!canSlideMonths() || weekRows === null || !monthInSight(weekRows)) {
      change();
      return;
    }
    slideMonths(by > 0 ? "month-on" : "month-back", change, slide);
  };

  const pick = (date: IsoDate): void => {
    setFocused(date);
    if (range.end !== null || date < range.start) {
      justEnded.current = null;
      onChange({ start: date, end: null });
      return;
    }
    justEnded.current = date;
    onChange({ start: range.start, end: date });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Enter") {
      const day = event.target instanceof HTMLElement ? event.target.dataset.date : undefined;
      if (day !== undefined && day === justEnded.current && day === range.end) {
        // Kept from pressing the day, and saved once however long it is held.
        event.preventDefault();
        if (!event.repeat) {
          onConfirm();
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
      const next = addDays(stop, step);
      steered.current = true;
      justEnded.current = null;
      // A week at most, so a day walked off the month is in the one beside it.
      if (firstOfMonth(next) === month) {
        setFocused(next);
      } else {
        stepMonth(next < month ? -1 : 1, () => {
          setFocused(next);
        });
      }
      return;
    }
    if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      // The day goes with the month, or the focus would be left on a day
      // that has gone from the grid.
      const by = event.key === "PageUp" ? -1 : 1;
      const next = sameDayIn(stop, by);
      steered.current = true;
      justEnded.current = null;
      stepMonth(by, () => {
        setFocused(next);
      });
    }
  };

  const before = shiftMonths(month, -1);
  const after = shiftMonths(month, 1);
  const weeks = weeksIn(month);
  const cells = Array.from({ length: weeks * DAYS_IN_WEEK }, (_unused, index) =>
    addDays(gridStart(month), index),
  );
  const { start, end } = range;
  /**
   * While the last day is being chosen, the furthest it may be. Null once both
   * ends are drawn, when a press anywhere begins the trip again.
   */
  const furthest = end === null ? addDays(start, maxSpanDays - 1) : null;

  return (
    <div>
      <div className="flex items-center">
        <span id={labelId} className="flex-1 text-small/none font-bold text-ink">
          {label}
        </span>
        <button
          type="button"
          aria-label={`Go to ${MONTH_AND_YEAR.format(isoDateAsUtc(before))}`}
          onClick={() => {
            stepMonth(-1);
          }}
          className={STEP}
        >
          <ChevronLeftIcon size={18} strokeWidth={2.75} />
        </button>
        <p aria-live="polite" className="min-w-[110px] text-center text-body/none font-bold text-ink">
          {MONTH_AND_YEAR.format(isoDateAsUtc(month))}
        </p>
        <button
          type="button"
          aria-label={`Go to ${MONTH_AND_YEAR.format(isoDateAsUtc(after))}`}
          onClick={() => {
            stepMonth(1);
          }}
          className={STEP}
        >
          <ChevronRightIcon size={18} strokeWidth={2.75} />
        </button>
      </div>

      {/* Which press comes next, in the words a desk's calendar uses over
          its months, between the row the month is stepped on and the
          month itself. Not read out as it changes, since the line under the
          month on Edit trip's page already is. */}
      <p className="mt-[10px] text-center text-body/none font-medium text-ink-muted">
        {end === null ? "Now choose the last day" : "Choose the first day"}
      </p>

      <div
        ref={grid}
        role="grid"
        aria-labelledby={labelId}
        onKeyDown={onKeyDown}
        className="mt-[10px] rounded-card border-[1.5px] border-rule bg-paper-raised py-3"
      >
        <div role="row" className="grid grid-cols-7 px-2">
          {WEEKDAYS.map((weekday, index) => (
            <span
              key={index}
              role="columnheader"
              className="pt-1 pb-2 text-center text-micro/none font-semibold text-ink-faint"
            >
              <span aria-hidden="true">{weekday.short}</span>
              <span className="sr-only">{weekday.full}</span>
            </span>
          ))}
        </div>

        {/* The weeks, which slide across under the days of the week as the
            month is stepped (see month-slide.css): the whole width inside
            the card's edge, so the days go out of sight at the edge itself. */}
        <div ref={slidingWeeks} role="rowgroup" className="calendar-month px-2">
          {Array.from({ length: weeks }, (_unused, week) => (
            <div role="row" key={week} className="mt-1 grid grid-cols-7">
              {cells.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK).map((date) => {
                if (parseIsoDate(date).month !== shown) {
                  return <span role="gridcell" key={date} />;
                }
                const isEnd = date === start || date === end;
                const tooFar = furthest !== null && date > furthest;
                const banded = end !== null && end > start && date >= start && date <= end;
                return (
                  <span
                    role="gridcell"
                    key={date}
                    aria-selected={isEnd}
                    className={[
                      "grid h-[42px] place-items-center",
                      banded ? "bg-terracotta-100" : "",
                      banded && date === start ? "rounded-l-pill" : "",
                      banded && date === end ? "rounded-r-pill" : "",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      data-date={date}
                      tabIndex={date === stop ? 0 : -1}
                      // Past the longest a trip may run: faint, and not offered
                      // to a press, but still reached by the keys, so walking
                      // them past it never drops the focus.
                      aria-disabled={tooFar ? true : undefined}
                      onClick={(event) => {
                        // The keys go on from the day pressed in every
                        // browser, Enter included: Safari, and Firefox on a
                        // Mac, leave a pressed button without the focus.
                        event.currentTarget.focus({ preventScroll: true });
                        if (!tooFar) {
                          pick(date);
                        }
                      }}
                      className={`grid h-10 w-10 place-items-center rounded-pill text-body/none font-bold tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta ${
                        isEnd
                          ? "bg-terracotta-800 text-paper"
                          : tooFar
                            ? "cursor-not-allowed text-ink-faint"
                            : "text-ink hover:bg-terracotta-100"
                      }`}
                    >
                      <span aria-hidden="true">{parseIsoDate(date).day}</span>
                      <span className="sr-only">{READABLE.format(isoDateAsUtc(date))}</span>
                    </button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
