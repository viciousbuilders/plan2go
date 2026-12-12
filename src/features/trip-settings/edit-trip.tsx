"use client";

import { useId, useState } from "react";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import { formatTripDates } from "@/core/time/date-range";
import { daysBetween } from "@/core/time/zoned";
import { tripTitleSchema } from "@/server/trips/trip-settings-input";
import { PencilIcon } from "@/ui/icons";
import { MENU_ITEM } from "@/ui/menu";
import { Notice } from "@/ui/notice";
import { Unfolding } from "@/ui/fold";
import { daysLost } from "./days-lost";
import type { DrawnRange } from "./month-calendar";
import { MonthCalendar } from "./month-calendar";
import { SheetRow } from "./sheet-row";
import { MenuPageRow, useMenuPages } from "./trip-menu";

/** Which field, over it: the interface's own tier in bold, as a label over a value. */
const LABEL = "text-small/none font-bold text-ink";

/**
 * The name's field: raised paper inside a 1.5px hairline, fifty tall, taking
 * the accent's edge while it is being typed in or was refused. 16px, as every
 * field on a phone is, since iOS zooms the whole page into a field set any
 * smaller.
 */
const NAME_FIELD =
  "min-h-[50px] w-full rounded-pill border-[1.5px] border-rule bg-paper-raised px-[18px] text-[16px]/none font-medium text-ink caret-terracotta outline-none placeholder:text-ink-faint focus-visible:border-terracotta aria-invalid:border-terracotta";

/** The one way off the page with something written: the accent's solid pill, across the sheet. */
const SAVE =
  "w-full rounded-pill bg-terracotta px-5 py-4 text-place/none font-semibold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

interface EditTripProps {
  readonly title: string;
  readonly startDate: string;
  readonly endDate: string;
  /**
   * How many stops each day has, first day first, so the page can say what a
   * shorter trip would take with it before it is saved.
   */
  readonly stopsByDay: readonly number[];
  /**
   * The name on its own, checked already: on the trip as Save trip is
   * pressed, with nothing to look up or work out, and said in the corner if
   * the server turns it away, the sheet having gone by then. Passed in rather
   * than imported, because a feature may not reach into the route that owns
   * the mutation.
   */
  readonly onRename: (title: string) => void;
  /**
   * The dates on their own: on the trip as Save trip is pressed, as a new name
   * is, the days they take off gone with whatever is on them, and said in the
   * corner if the server turns them away.
   */
  readonly onDates: (startDate: string, endDate: string) => void;
}

/**
 * The trip's name and dates as a phone changes them, on Edit trip's page of
 * the menu's sheet, which comes up as Share trip's does: under "Plan your
 * trip" and the arrow back to the cards. On it, as design 1b draws the start
 * of a trip less its main city: the name's field, the month to draw the dates
 * on, and under them what has been drawn, the dates and how many days they
 * come to, over Save trip.
 *
 * Nothing is written until Save trip is pressed, and it cannot be until both
 * ends are drawn and something differs from the trip. Enter saves as Save
 * trip does, in the name's field and on the day that has just ended the dates
 * (see MonthCalendar), and with nothing changed puts the sheet away, there
 * being nothing to write. Going back to the cards, or putting the sheet away,
 * leaves the trip as it was. Once it is saved the sheet goes, and what is left
 * is the trip as it now is. A new name and new dates are on the trip as Save
 * trip is pressed, and the sheet goes at once. Dates that take a day with
 * stops on it off the trip are said for what they cost before Save trip is
 * pressed, and go the same way.
 *
 * Saved by hand rather than by a form: the menu is drawn inside the form on
 * the name's row, and a form cannot hold another.
 */
function EditTripPage({ title, startDate, endDate, stopsByDay, onRename, onDates }: EditTripProps) {
  const pages = useMenuPages();
  const fieldId = useId();
  const [name, setName] = useState(title);
  const [range, setRange] = useState<DrawnRange>({ start: startDate, end: endDate });
  /** Why the name cannot be saved, until anything on the page changes. */
  const [refusal, setRefusal] = useState<string | null>(null);
  /** What saving dates that come to fewer days would take with it, or null. */
  const lost =
    range.end === null ? null : daysLost(stopsByDay, daysBetween(range.start, range.end) + 1);
  /** Whether anything on the page differs from the trip, the name trimmed as the save trims it. */
  const changed = name.trim() !== title || range.start !== startDate || range.end !== endDate;

  const save = (): void => {
    const last = range.end;
    if (last === null) {
      return;
    }
    const sameDates = range.start === startDate && last === endDate;
    // Trimmed, as the save trims it: spaces round the same name are no change.
    const sameName = name.trim() === title;
    if (sameName && sameDates) {
      pages.close();
      return;
    }
    const named = tripTitleSchema.safeParse(name);
    if (!named.success) {
      setRefusal(named.error.issues[0]?.message ?? "Check the name and save it again.");
      return;
    }
    if (!sameName) {
      onRename(named.data);
    }
    if (!sameDates) {
      onDates(range.start, last);
    }
    pages.close();
  };

  return (
    <div className="flex flex-col">
      <label htmlFor={`${fieldId}-name`} className={LABEL}>
        Trip name
      </label>
      {/* Not `required`, for the reason the name's row gives: empty is
          refused by the save, in the product's own sentence. */}
      <input
        id={`${fieldId}-name`}
        type="text"
        maxLength={80}
        value={name}
        placeholder="Trip name"
        aria-invalid={refusal !== null}
        // Enter saves the page and puts the sheet away, so a phone's
        // keyboard names the key for finishing rather than for a new line.
        enterKeyHint="done"
        onChange={(event) => {
          setName(event.target.value);
          setRefusal(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            // The form round the menu is the name row's, so Enter is kept
            // from it and saves this page instead.
            event.preventDefault();
            save();
          }
        }}
        className={`mt-[10px] ${NAME_FIELD}`}
      />
      {/* Brought into sight as it unfolds: on a short window Save trip is at
          the foot of a sheet scrolled down to it, and the name over the
          month is out of sight above. */}
      <Unfolding value={refusal} inSight>
        {(words) => (
          <Notice role="alert" size="meta" className="mt-2">
            {words}
          </Notice>
        )}
      </Unfolding>

      <div className="mt-6">
        <MonthCalendar
          label="Dates"
          range={range}
          maxSpanDays={MAX_TRIP_DAYS}
          onChange={(drawn) => {
            setRange(drawn);
            setRefusal(null);
          }}
          onConfirm={save}
        />
      </div>

      <p
        aria-live="polite"
        className="mt-5 text-center text-body/[1.3] font-semibold text-ink-muted tabular-nums"
      >
        {range.end === null ? "Now pick your last day" : formatTripDates(range.start, range.end)}
      </p>
      {/* Said before the save rather than found out after it: the days past
          the new end go, and what is planned on them with them. */}
      <Unfolding value={lost}>
        {(words) => (
          <Notice role="alert" size="meta" className="mt-3">
            {words}
          </Notice>
        )}
      </Unfolding>
      <button
        type="button"
        onClick={save}
        disabled={range.end === null || !changed}
        className={`mt-3 ${SAVE}`}
      >
        Save trip
      </button>
    </div>
  );
}

/**
 * The row in the trip's menu that turns the sheet into Edit trip's page. On a
 * phone only: on a desk the name and the dates are changed where they are
 * read, on the name's row. When the page is left, the focus comes back here.
 */
export function EditTrip(props: EditTripProps) {
  return (
    <MenuPageRow
      title="Plan your trip"
      content={<EditTripPage {...props} />}
      className={`${MENU_ITEM} lg:hidden`}
    >
      <SheetRow icon={PencilIcon} title="Edit trip" detail="Name, start date and duration" tint="plum" />
    </MenuPageRow>
  );
}
