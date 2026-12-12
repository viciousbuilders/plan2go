"use client";

import type { ReactNode } from "react";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import { daysBetween } from "@/core/time/zoned";
import { formatTripDates } from "@/core/time/date-range";
import { HEADING_BAND, HEADING_BODY, HEADING_DATES } from "@/ui/panel-heading";
import { useLocalToday } from "@/ui/use-local-today";
import { DateRangeField } from "./date-range-field";
import { daysLost } from "./days-lost";
import { Notice } from "@/ui/notice";
import { Unfolding } from "@/ui/fold";

export interface TripSettingsOutcome {
  readonly saved: boolean;
  readonly error: string | null;
  /** Which field the message is about, or null when it is about the form. */
  readonly field: "title" | null;
}

export const UNSAVED: TripSettingsOutcome = { saved: false, error: null, field: null };

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The name is the heading of the whole panel, so it is set at the title
 * step, over every other heading on it: a step under the headline it once
 * was, since it sits on one pill with its dates and its menu now and a name
 * at the headline step outgrew the pill. The dates and the actions beside it
 * are sized to its line box rather than the other way round, so the row is
 * still one height with the name the tallest thing in it.
 *
 * That height is stated, thirty, rather than left to the line height: Firefox
 * sets a field's line at the face's own height whatever it is told, which
 * made the row a dozen pixels taller there than anywhere else.
 *
 * It shares its row with the trip's actions and gives way to them, down to the
 * width a trip name still reads at, below which the row wraps instead.
 *
 * Not on a phone, where the name is the page's headline in plain words and is
 * changed under Edit trip in the trip's menu. The field stays in the form
 * there, out of sight, so the form still carries the name.
 */
// `outline-none` sets the outline's style to none for every state, the
// keyboard's included, so the ring says solid again for itself; without it
// the ring had its width, offset and colour and was never drawn.
const NAME_FIELD =
  "h-[30px] min-w-0 flex-1 border-0 bg-transparent px-0 py-0 font-display text-title tracking-[-0.01em] text-ink caret-terracotta outline-none placeholder:text-ink-faint aria-invalid:text-terracotta-700 focus-visible:rounded-[6px] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-[4px] focus-visible:outline-terracotta max-lg:hidden";

interface TripSettingsProps {
  readonly slug: string;
  /** Travels with the form: the save is a change, and changes need the key. */
  readonly editKey: string;
  readonly title: string;
  readonly startDate: string;
  readonly endDate: string;
  /**
   * How many stops each day has, first day first, so the dates can say what a
   * shorter trip would take with it before it is saved.
   */
  readonly stopsByDay: readonly number[];
  /**
   * What can be done to the trip as a whole. It sits on the name's row, at the
   * top of the panel, because that row is the trip itself rather than a day in
   * it. Passed in for the same reason the save is: a feature does not know the
   * app's routes or its mutations.
   */
  readonly actions: ReactNode;
  /**
   * The strip of days, under the trip's name. It is passed through rather than
   * rendered here because choosing a day is the planner's business; this only
   * owns the card it sits on.
   */
  readonly tabs: ReactNode;
  /**
   * Passed in rather than imported, because a feature may not reach into the
   * route that owns the mutation.
   */
  readonly onSave: (
    previous: TripSettingsOutcome,
    formData: FormData,
  ) => Promise<TripSettingsOutcome>;
  /**
   * The dates on their own, for dates that take no day with stops on it off
   * the trip: on the trip as Save dates is pressed, and said in the corner if
   * the server turns them away, the calendar having been put away by then.
   */
  readonly onDates: (startDate: string, endDate: string) => void;
}

/** Whole days from one end of the trip to the other, or null while it is unreadable. */
function spanOf(first: string, last: string): number | null {
  if (!CALENDAR_DATE.test(first) || !CALENDAR_DATE.test(last)) {
    return null;
  }
  const days = daysBetween(first, last) + 1;
  return days < 1 ? null : days;
}

/**
 * The trip's name and the two ends of it, edited where they are read. There is
 * no page in front of the planner asking for them, so this is the only place
 * they are set, and a trip that runs through more than one city is named for
 * the trip rather than for a place in it.
 *
 * Nothing here has a standing save button. The name commits when you leave the
 * field or press enter, and the dates commit from inside the calendar that
 * changed them, so a panel nobody is editing stays quiet above the day it is
 * describing.
 */
export function TripSettings({
  slug,
  editKey,
  title,
  startDate,
  endDate,
  stopsByDay,
  actions,
  tabs,
  onSave,
  onDates,
}: TripSettingsProps) {
  const [state, submit, pending] = useActionState(onSave, UNSAVED);
  /** For the calendar's ring: today on the reader's clock, the day the tabs mark too. */
  const today = useLocalToday();
  const [name, setName] = useState(title);
  const [first, setFirst] = useState(startDate);
  const [last, setLast] = useState(endDate);
  /** What the trip last said, so a change arriving from it can be recognised. */
  const [stored, setStored] = useState({ title, startDate, endDate });
  const fieldId = useId();
  const form = useRef<HTMLFormElement | null>(null);

  /**
   * The name the save refused, while it is still the name in the field. The
   * refusal is about a value, not about the field: once a letter of it has
   * changed, what is there is a new name nobody has judged yet, and it is
   * shown in ink rather than in the colour of the refusal, with the sentence
   * about the old one gone. Set from the outcome as it arrives, and let go of
   * on the first change after it.
   */
  const [refused, setRefused] = useState<string | null>(null);
  const [answered, setAnswered] = useState(state);
  if (answered !== state) {
    setAnswered(state);
    setRefused(state.field === "title" ? name : null);
  }
  const nameRefused = refused !== null && refused === name;

  /**
   * The trip can change underneath this form: saving from it, or clearing the
   * trip, which puts the name and both dates back to what a new trip has. These
   * three fields hold what is being typed, so they have to follow it, or the
   * form goes on showing a trip that no longer exists while the days beside it
   * show the real one.
   *
   * Adjusted during the render that carries the new value rather than in an
   * effect, because an effect would paint the stale one first.
   */
  if (
    stored.title !== title ||
    stored.startDate !== startDate ||
    stored.endDate !== endDate
  ) {
    setStored({ title, startDate, endDate });
    setName(title);
    setFirst(startDate);
    setLast(endDate);
  }

  const span = spanOf(first, last);
  const datesChanged = first !== startDate || last !== endDate;
  /** What saving dates that come to fewer days would take with it, or null. */
  const lost = daysLost(stopsByDay, span);
  /** The name has no button of its own, so leaving the field is the commit. */
  const commitName = (): void => {
    if (!pending && name !== title) {
      form.current?.requestSubmit();
    }
  };

  /**
   * Closing the calendar without saving puts the dates back. Otherwise a change
   * would sit in the form with the only button that could save it hidden inside
   * the panel that has just closed.
   */
  const abandonDates = (): void => {
    setFirst(startDate);
    setLast(endDate);
  };

  /** The calendar's own way to put itself away, handed over by it. */
  const putCalendarAway = useRef<(() => void) | null>(null);
  /**
   * Whether what is on its way to the server was sent from the calendar, by
   * Save dates or by Enter, rather than by the name's field.
   */
  const sendingDates = useRef(false);

  /**
   * Dates saved put the calendar away, as saving puts a phone's sheet away:
   * there is nothing left in it to do. Turned away, it stays, with the dates
   * drawn and what went wrong said.
   */
  useEffect(() => {
    if (pending || !sendingDates.current) {
      return;
    }
    sendingDates.current = false;
    if (state.error === null) {
      putCalendarAway.current?.();
    }
  }, [pending, state]);

  /**
   * The dates drawn, saved, from Save dates or from Enter on the day that
   * ended them, or with nothing changed the calendar put away, as there is
   * nothing to save. Dates that take nothing planned off the trip are on it at
   * once, and the calendar goes. Dates that take a day with stops on it off
   * are said for what they cost before they are pressed, and written first,
   * through the form, as deleting a day is: the calendar goes once they are,
   * and stays, with what went wrong, if they are turned away.
   */
  const saveDates = (): void => {
    if (pending) {
      return;
    }
    if (!datesChanged) {
      putCalendarAway.current?.();
      return;
    }
    if (span === null) {
      return;
    }
    if (stopsByDay.slice(span).some((stops) => stops > 0)) {
      sendingDates.current = true;
      form.current?.requestSubmit();
      return;
    }
    putCalendarAway.current?.();
    onDates(first, last);
  };

  const datesFooter =
    datesChanged || pending ? (
      <>
        {/* Said before the save rather than found out after it: the days
            past the new end go, and what is planned on them with them. */}
        <Unfolding value={lost}>
          {(words) => (
            <Notice role="alert" size="meta" className="mb-3">
              {words}
            </Notice>
          )}
        </Unfolding>
        <button
          type="button"
          disabled={pending}
          onClick={saveDates}
          className="w-full rounded-pill bg-terracotta px-5 py-[10px] text-body font-semibold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
        >
          {pending ? "Saving" : "Save dates"}
        </button>
      </>
    ) : null;

  return (
    <form action={submit} ref={form}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="editKey" value={editKey} />

      <label className="sr-only" htmlFor={`${fieldId}-title`}>
        Trip name
      </label>
      <div className={`${HEADING_BAND} relative`}>
        {/* Not `required`. requestSubmit runs the browser's own validation, and
            a field marked required stops there and puts up a grey system
            bubble reading "Please fill out this field", in a typeface this
            product does not use and words it did not write. Empty is refused
            below instead, in our own sentence and our own panel. */}
        <input
          id={`${fieldId}-title`}
          name="title"
          type="text"
          aria-invalid={nameRefused}
          maxLength={80}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              // Committed here rather than left to the browser, whose own
              // submission on Enter depends on what else the form holds.
              event.preventDefault();
              commitName();
            }
          }}
          className={NAME_FIELD}
        />
        {/* The name on a phone: the page's headline, at the step the trip's
            name is set at wherever it heads a page, drawn as a reader's is.
            Plain words, since it is changed under Edit trip in the menu. On a
            desk the field above shows the name, and this stays as the page's
            heading for a screen reader, out of sight, so the page still has
            one to be found by. */}
        <h1 className="min-w-0 font-display text-headline tracking-[-0.01em] break-words text-ink lg:sr-only">
          {title}
        </h1>
        {/* Under the name on a phone, where nothing on the row sets them: the
            trip's dates as they are saved, set under Edit trip as well. */}
        <p className={HEADING_DATES}>{formatTripDates(startDate, endDate)}</p>
        <DateRangeField
          id={`${fieldId}-dates`}
          startName="startDate"
          endName="endDate"
          label="Dates"
          hint="Change the trip's dates"
          start={first}
          end={last}
          today={today}
          maxSpanDays={MAX_TRIP_DAYS}
          onChange={(range) => {
            setFirst(range.start);
            setLast(range.end);
          }}
          footer={datesFooter}
          onClose={abandonDates}
          onConfirm={saveDates}
          closeRef={putCalendarAway}
          size="inline"
        />

        {actions}

        {span === null ? (
          <Notice role="alert" shape="bubble" className="right-0 max-w-full">
              The last day is before the first day.
          </Notice>
        ) : null}

        {/* Hangs off the field, where the browser would have put its own bubble,
            and over what is under it rather than in the column with it. In the
            flow it would push the dates and the whole day down the moment it
            appeared, so saying what is wrong would rearrange the panel. */}
        {nameRefused && state.error !== null ? (
          <Notice role="alert" shape="bubble" className="left-0 max-w-full">
              {state.error}
          </Notice>
        ) : null}
      </div>

      <div className={HEADING_BODY}>
        {tabs}

        <Unfolding value={state.field === null ? state.error : null}>
          {(words) => (
            <Notice role="alert" size="meta" className="mt-3 mb-[7px]">
              {words}
            </Notice>
          )}
        </Unfolding>
      </div>
    </form>
  );
}
