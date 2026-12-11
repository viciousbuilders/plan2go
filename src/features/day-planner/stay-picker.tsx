"use client";

import { useRef, useState } from "react";
import { formatDuration, MINUTES_PER_HOUR } from "@/core/time/minutes";
import { afterPress } from "@/ui/after-press";
import { ChevronDownIcon, ChevronUpIcon, HourglassIcon } from "@/ui/icons";
import { useDropPanel } from "@/ui/use-drop-panel";
import { useOutsidePress } from "@/ui/use-outside-press";
import { ColumnPicker } from "./column-picker";
import { formatStay } from "./format-stay";

/** A whole day at most: a stay is part of a day, and the day has twenty-four hours. */
const HOURS = Array.from({ length: 25 }, (_unused, hour) => hour);

/**
 * Five minutes a row. A stay is a rough intention, not a measurement, and a
 * column of sixty rows asked for a precision nobody planning a morning has.
 */
const MINUTES = Array.from({ length: 12 }, (_unused, step) => step * 5);

/**
 * How long the stop lasts, on a small pill drawn on the card's own ground:
 * the hourglass in the accent in front of the number, the chevron after it
 * saying it opens. An hourglass and not a clock, because the clock on the same
 * line is when the place is open, and one glyph for both a length and a time
 * of day left "1 hr" to be read as either. The card's own number to set; the
 * day's leaving time, on the first card or the start point, is the other pill
 * on the day that opens these columns, and carries the same chevron so the two
 * are found the same way. The edge takes the accent under the pointer and
 * keeps it while the picker is open.
 *
 * No fill of its own, so it is whatever the card is: raised paper at rest, and
 * sunk with the rest of the card while the card is under the pointer, here or
 * on the map. Filled with raised paper it stayed at the card's resting colour
 * while the card around it sank, a patch of the card left behind. Under the
 * pointer itself nothing changes, since the card does not sink while the
 * pointer is on one of its controls, and the pill is raised paper there as it
 * always was.
 */
const TRIGGER =
  "flex h-8 items-center gap-2 rounded-pill border bg-transparent pr-[10px] pl-3 text-small/none font-semibold text-ink tabular-nums hover:border-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

interface StayPickerProps {
  /** For the name the control is read out by: the time is at somewhere. */
  readonly placeName: string;
  /** How long the stop lasts, in whole minutes. */
  readonly value: number;
  readonly onChoose: (minutes: number) => void;
}

/**
 * The time spent at a stop, picked rather than stepped: two columns, hours
 * and minutes, opening on what is set, each choice showing on the pill the
 * moment it is clicked, and clicking away is what closes it. The columns
 * are the same ones the day's leaving time opens, since the two are the
 * same kind of question, one about a clock and one about a length.
 *
 * Nothing is written while a stay is still being chosen. The picker writes
 * when it closes, so an afternoon picked as an hour and then a minute is one
 * trip to the server rather than two, and one set of times worked out rather
 * than two. The day after the stop moves as it closes, and the pill can be
 * opened again at once.
 */
export function StayPicker({ placeName, value, onChoose }: StayPickerProps) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  // The stay the day has is what the pill shows, and goes back to if a choice
  // is refused, unless the picker is open on another that has not been written
  // yet, which must not be snatched back by the one that went before it.
  if (seen !== value) {
    setSeen(value);
    if (!open) {
      setDraft(value);
    }
  }

  const hour = Math.floor(draft / MINUTES_PER_HOUR);
  const minute = draft % MINUTES_PER_HOUR;

  /**
   * Setting the stay to what it already was is not a change worth a write. The
   * day moves as a new one is written, so closed by a press on something else
   * it is written once that press has landed.
   */
  const close = (by?: Event): void => {
    setOpen(false);
    if (draft !== value) {
      afterPress(by, () => {
        onChoose(draft);
      });
    }
  };

  useOutsidePress(container, open, close);
  const picker = useDropPanel(open);

  return (
    <div ref={container} className="relative flex flex-none items-center">
      <button
        type="button"
        ref={trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        // Said under the pointer in the words it is read out with, since "1
        // hr" on a card of times does not say whose hour it is. On the button
        // alone, so the columns it opens do not say it over every choice.
        title="Time at this place"
        // Escape puts the columns away from here as well as from inside
        // them, the focus staying where it is. One layer for one press, so
        // nothing further out hears it too.
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
        onClick={() => {
          if (open) {
            close();
            return;
          }
          setOpen(true);
        }}
        className={`${TRIGGER} ${open ? "border-terracotta" : "border-rule"}`}
      >
        <HourglassIcon size={15} strokeWidth={2.5} className="shrink-0 text-terracotta" />
        {/* The unit dropped once there is an hour in front of it, as the pill
            has room for; read out in full, with what the time is at. */}
        <span aria-hidden="true">{formatStay(draft)}</span>
        <span className="sr-only">{`Time at ${placeName}, ${formatDuration(draft)}`}</span>
        {open ? (
          <ChevronUpIcon size={12} strokeWidth={2.75} className="shrink-0 text-ink-muted" />
        ) : (
          <ChevronDownIcon size={12} strokeWidth={2.75} className="shrink-0 text-ink-muted" />
        )}
      </button>

      {picker.drawn ? (
        <ColumnPicker
          motion={picker}
          label={`Time at ${placeName}`}
          align="left"
          onEscape={() => {
            close();
            trigger.current?.focus();
          }}
          columns={[
            {
              unit: "hr",
              values: HOURS,
              chosen: hour,
              format: String,
              onPick: (one) => {
                setDraft(one * MINUTES_PER_HOUR + minute);
              },
            },
            {
              unit: "min",
              values: MINUTES,
              chosen: minute,
              format: String,
              onPick: (one) => {
                setDraft(hour * MINUTES_PER_HOUR + one);
              },
            },
          ]}
        />
      ) : null}
    </div>
  );
}
