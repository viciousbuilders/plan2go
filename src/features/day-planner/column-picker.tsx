"use client";

import type { AnimationEvent } from "react";
import { useEffect, useRef } from "react";
import "./column-picker.css";

/**
 * Seven rows showing, the chosen one in the middle, more either side. As
 * narrow as two digits in a pill can be: the columns are read, not searched,
 * and a wide panel over a small control looked like more than it was.
 */
/**
 * Seven rows in sight. On a phone each row is thirty six tall rather than
 * twenty eight, a finger's height, and the column a little wider for it.
 */
const LIST =
  "column-picker-list h-[196px] w-[44px] overflow-y-auto max-lg:h-[252px] max-lg:w-[52px]";

// Two digits every time, so they are centred rather than ranged left against
// a column no wider than they are.
const ROW =
  "block w-full rounded-chip py-[6px] text-center font-display text-time text-ink tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta max-lg:py-[10px]";

/**
 * The colours a row is picked out in, from the ramp of the control the picker
 * hangs from: the accent's under every control but one, and sage's under the
 * start of a day, on a desk as on a phone, which stands on sage, so the
 * picker reads as that start's own. The chosen row in the ramp's 800 with its digits in paper, as a
 * chosen chip is; any other row in its 100 under the pointer. The ring that
 * shows the keyboard stays the accent's, as it is on every control.
 */
const TONES = {
  accent: { row: "hover:bg-terracotta-100", chosen: "bg-terracotta-800 text-paper" },
  sage: { row: "hover:bg-sage-100", chosen: "bg-sage-800 text-paper" },
} as const;

interface PickerColumn {
  /**
   * The unit over the column, in the word a duration is written with: "hr",
   * "min". Over a clock's columns as much as a duration's, so every picker
   * in the product opens the same way and a column is never a bare list of
   * numbers to work out the meaning of.
   */
  readonly unit: string;
  readonly values: readonly number[];
  readonly chosen: number;
  readonly format: (value: number) => string;
  readonly onPick: (value: number) => void;
}

interface ColumnPickerProps {
  readonly label: string;
  readonly columns: readonly PickerColumn[];
  /** Which end of the control it hangs from, so it opens over the page and not off it. */
  readonly align: "left" | "right";
  readonly onEscape: () => void;
  /** Sage under the start of a day; the accent everywhere else. */
  readonly tone?: keyof typeof TONES;
  /**
   * How it comes and goes, from its owner's useDropPanel: on a desk it drops
   * open from under the control and lifts back away, nothing in it answering
   * while it goes.
   */
  readonly motion: {
    readonly leaving: boolean;
    readonly className: string;
    readonly onAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
  };
}

/**
 * The panel under a control that is set by picking rather than typing: a
 * column for each part of the value, opening on what is set, each choice
 * showing on the control the moment it is clicked, and no button to press
 * afterwards. Whoever opens it decides what closing it means. Not the
 * browser's own picker, which is drawn by the browser in the browser's
 * colours and cannot be reached from the page; this is drawn in the palette
 * from DESIGN.md.
 *
 * Rendered only while open, or lifting away on a desk once closed, so
 * opening is mounting, and mounting is when each column scrolls to the row it
 * is set to.
 *
 * To the keys each column is one stop, on its chosen row, as a set of radio
 * buttons is: the arrow keys, Home and End pick another row and the focus
 * goes with them, and Tab goes on to the next column and then out of the
 * picker, which closes it. With a stop on every row, getting past a picker
 * of hours and minutes took thirty six presses of Tab.
 */
export function ColumnPicker({
  label,
  columns,
  align,
  onEscape,
  tone = "accent",
  motion,
}: ColumnPickerProps) {
  const panel = useRef<HTMLDivElement | null>(null);

  /** Every column opens on what is chosen, rather than at the top. */
  useEffect(() => {
    const lists = panel.current?.querySelectorAll<HTMLElement>(".column-picker-list") ?? [];
    for (const list of lists) {
      const row = list.querySelector<HTMLElement>('[data-chosen="true"]');
      if (row === null) {
        continue;
      }
      list.scrollTop = row.offsetTop - list.clientHeight / 2 + row.clientHeight / 2;
    }
  }, []);

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={label}
      inert={motion.leaving}
      onAnimationEnd={motion.onAnimationEnd}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onEscape();
        }
      }}
      // Grown from the corner under the control, the end it hangs from.
      className={`absolute top-full z-30 mt-2 flex gap-[2px] rounded-panel border border-rule bg-paper-raised p-[6px] shadow-md ${
        align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"
      } ${motion.className}`}
    >
      {columns.map((column, index) => (
        <div key={index} className="flex flex-col">
          <p className="pt-[3px] pb-[5px] text-center text-label font-semibold text-ink-muted">
            {column.unit}
          </p>
          <div className={LIST} data-column={index}>
            {column.values.map((value, at) => {
              const chosen = value === column.chosen;
              return (
                <button
                  key={value}
                  type="button"
                  data-chosen={chosen}
                  tabIndex={chosen ? 0 : -1}
                  onClick={() => {
                    column.onPick(value);
                  }}
                  onKeyDown={(event) => {
                    const last = column.values.length - 1;
                    const to =
                      event.key === "ArrowDown"
                        ? Math.min(at + 1, last)
                        : event.key === "ArrowUp"
                          ? Math.max(at - 1, 0)
                          : event.key === "Home"
                            ? 0
                            : event.key === "End"
                              ? last
                              : null;
                    if (to === null) {
                      return;
                    }
                    const next = column.values[to];
                    if (next === undefined) {
                      return;
                    }
                    // Kept from the list, which would scroll a row's height
                    // on its own as well.
                    event.preventDefault();
                    column.onPick(next);
                    panel.current
                      ?.querySelector<HTMLElement>(
                        `[data-column="${String(index)}"] > :nth-child(${String(to + 1)})`,
                      )
                      ?.focus();
                  }}
                  className={`${ROW} ${chosen ? TONES[tone].chosen : TONES[tone].row}`}
                >
                  {column.format(value)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
