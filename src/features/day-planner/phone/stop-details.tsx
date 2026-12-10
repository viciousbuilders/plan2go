"use client";

import type { PointerEvent } from "react";
import { useEffect, useRef, useState, useTransition } from "react";
import { formatDuration } from "@/core/time/minutes";
import { CalendarIcon, ChevronDownIcon, ChevronUpIcon, ClockIcon, MinusIcon, PlusIcon } from "@/ui/icons";
import { Notice } from "@/ui/notice";
import { Unfolding } from "@/ui/fold";
import { useScrollBar } from "@/ui/use-scroll-bar";
import type { DayPlan } from "@/core/model/day";
import type { DayActions, EditOutcome } from "../day-actions";
import { formatDayDate, formatDayTab } from "../format-day-date";
import { formatDayTime } from "../format-day-time";
import { hoursOn } from "../format-opening-hours";
import { StopNote } from "../stop-note";
import type { ShownDay } from "../unsaved/shown-days";

/** What can be done to a stop from its sheet. */
export type StopActions = Pick<DayActions, "setStay" | "setNote" | "moveStop" | "moveStopToDay">;

/**
 * Where a moving pill would take the stop, said while a pointer is on the
 * pill: to the end of another day, or to another place in its own day,
 * counted from zero. The planner beside the sheet marks that day or that
 * place, so the move is seen before it is pressed.
 */
export type MoveAim =
  | { readonly kind: "day"; readonly dayId: DayPlan["id"] }
  | { readonly kind: "place"; readonly toPosition: number };

/** A quarter of an hour a press: the smallest amount of time worth naming on a day. */
const STAY_STEP = 15;

/** A whole day at most: a stay is part of a day, and the day has twenty-four hours. */
const LONGEST_STAY = 24 * 60;

/** How long the stepper waits after the last press before the stay is written. */
const WRITE_AFTER_MS = 700;

const ROW = "flex items-start gap-[10px] text-body font-medium text-ink tabular-nums";

const STEP =
  "grid h-11 w-11 shrink-0 place-items-center rounded-pill bg-neutral-200 text-ink hover:bg-neutral-300 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/**
 * A moving pill under the pointer. On a desk it takes the accent: its edge
 * the whole accent, as a pill's edge does under the pointer everywhere else,
 * its ground the accent's lightest tint and its words and glyph the accent's
 * step for words, so the day or the way a press would send the stop is plain
 * before it is pressed. The grey it had was a step off the sheet's paper, and
 * did not read as anything happening. Instant, as every hover is, and never
 * on a pill that cannot be pressed. A phone keeps the grey, since a finger has
 * nothing to hover with.
 */
const PILL_HOVER =
  "max-lg:hover:bg-neutral-200 max-lg:disabled:hover:bg-transparent lg:enabled:hover:border-terracotta lg:enabled:hover:bg-terracotta-100 lg:enabled:hover:text-terracotta-700";

/**
 * A pill that moves the stop one place earlier or later in its day. Forty four
 * tall on a phone, a finger's; forty on a desk, the height of the sheet's own
 * pill under them that takes the stop off, so every pill in the sheet is one
 * size there, and the moving pills are not the biggest thing in it.
 */
const MOVE = `flex h-11 flex-1 items-center justify-center gap-2 rounded-pill border-[1.5px] border-rule text-small/none font-semibold text-ink ${PILL_HOVER} disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta lg:h-10`;

/**
 * Another day the stop can go to: one of the moving pills, as wide as its
 * words rather than half the sheet, in the words the map's chips name a day,
 * and as tall as the others.
 */
const DAY_CHIP = `flex h-11 shrink-0 items-center rounded-pill border-[1.5px] border-rule px-4 text-small/none font-semibold whitespace-nowrap text-ink tabular-nums ${PILL_HOVER} disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta lg:h-10`;

/**
 * How long the stop lasts, stepped a quarter of an hour at a time, as design
 * 1b's page for a stop has it: "Stay for", a minus, the stay in the display
 * face, a plus. Each press shows at once and nothing is written until the
 * presses stop, so going from one hour to two is one write rather than four.
 * A stay still waiting to be written when the sheet goes is written then.
 */
function StayStepper({
  placeName,
  value,
  onChoose,
}: {
  readonly placeName: string;
  readonly value: number;
  readonly onChoose: (minutes: number) => void;
}) {
  const [draft, setDraft] = useState(value);
  /** A stay pressed for and not written yet. */
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(value);

  // A stay that came back from the server is what the stepper shows, unless
  // presses since are waiting to be written, which it must not snatch back.
  if (seen !== value) {
    setSeen(value);
    if (!held) {
      setDraft(value);
    }
  }

  const latest = useRef({ draft, held, value, onChoose });
  useEffect(() => {
    latest.current = { draft, held, value, onChoose };
  });

  useEffect(() => {
    if (!held) {
      return;
    }
    const timer = setTimeout(() => {
      setHeld(false);
      if (latest.current.draft !== latest.current.value) {
        latest.current.onChoose(latest.current.draft);
      }
    }, WRITE_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [held, draft]);

  useEffect(
    () => () => {
      const last = latest.current;
      if (last.held && last.draft !== last.value) {
        last.onChoose(last.draft);
      }
    },
    [],
  );

  const step = (by: number): void => {
    setDraft((now) => Math.min(LONGEST_STAY, Math.max(0, now + by)));
    setHeld(true);
  };

  return (
    <div className="flex items-center gap-[10px] rounded-card bg-sheet py-2 pr-2 pl-[18px]">
      <span className="flex-1 text-body font-bold text-ink">Stay for</span>
      <button
        type="button"
        onClick={() => {
          step(-STAY_STEP);
        }}
        disabled={draft <= 0}
        aria-label={`Less time at ${placeName}`}
        className={STEP}
      >
        <MinusIcon size={16} strokeWidth={3} />
      </button>
      <span
        aria-live="polite"
        className="min-w-[92px] text-center font-display text-place text-ink tabular-nums"
      >
        {formatDuration(draft)}
      </span>
      <button
        type="button"
        onClick={() => {
          step(STAY_STEP);
        }}
        disabled={draft >= LONGEST_STAY}
        aria-label={`More time at ${placeName}`}
        className={STEP}
      >
        <PlusIcon size={16} strokeWidth={3} />
      </button>
    </div>
  );
}

interface StopDetailsProps {
  /** The day the stop is on, which need not be the day open in the strip. */
  readonly day: ShownDay;
  /** Where that day is in the trip, counted from zero, for the words that name it. */
  readonly dayIndex: number;
  /** Every day of the trip, in order, for the others the stop can be moved to. */
  readonly days: readonly DayPlan[];
  readonly stopId: string;
  /** Null for a reader who holds no edit link, who reads all of this and changes none of it. */
  readonly actions: StopActions | null;
  /** Whether the sheet this is in is on its way off the page, and nothing more can be said in it. */
  readonly leaving: boolean;
  /**
   * Told where a moving pill would take the stop while a pointer is on it,
   * and null once nothing is. Never under a finger, which has no hover.
   */
  readonly onAim: (aim: MoveAim | null) => void;
  /**
   * Told why a move was refused when the sheet had gone by the time the answer
   * came, and could not say so itself.
   */
  readonly onRefused: (words: string) => void;
}

/**
 * The stop's own part of its sheet on a phone, under the place's name, as
 * design 1b's page for a stop has it: when the place is open, when the day
 * reaches it and leaves it, and how long is spent there. On a phone the day
 * is read on its cards and a stop is changed here, so for someone who may edit
 * the note is a field, the stay under it is a stepper, and the stop can be
 * moved one place earlier or later in the day, or to the end of another day,
 * which on a desk is done by dragging its card, along the day or onto a day
 * in the strip as well. It is taken off the day by the sheet's own button.
 *
 * On a desk the card beside the map carries the times, the stay and the
 * note, so of all this only the two ways of moving the stop are drawn there,
 * under the same headings: the same choices as dragging, for someone who
 * would rather press than drag. With neither, nothing is drawn, so the sheet
 * keeps no room for it.
 */
export function StopDetails({
  day,
  dayIndex,
  days,
  stopId,
  actions,
  leaving,
  onAim,
  onRefused,
}: StopDetailsProps) {
  const [error, setError] = useState<string | null>(null);
  const [, startWriting] = useTransition();
  const watchDays = useScrollBar("x");

  /**
   * An aim is taken back when the sheet goes or turns to another place, which
   * no pointer leaving a pill says, or the planner would go on marking a move
   * nobody can press any more.
   */
  const latestAim = useRef(onAim);
  useEffect(() => {
    latestAim.current = onAim;
  });
  useEffect(
    () => () => {
      latestAim.current(null);
    },
    [],
  );

  /** Whether the sheet is still here to be read, for the answer to a move made from it. */
  const here = useRef(false);
  useEffect(() => {
    here.current = !leaving;
    return () => {
      here.current = false;
    };
  }, [leaving]);

  const index = day.computed.stops.findIndex((stop) => stop.stopId === stopId);
  const stop = day.computed.stops[index];
  const planned = day.plan.stops.find((one) => one.id === stopId);
  if (stop === undefined || planned === undefined) {
    return null;
  }

  const dayName = `Day ${String(dayIndex + 1)}`;
  const hours = hoursOn(planned.place, day.plan);
  /**
   * Whether its times are still being worked out after a change to the day.
   * Said in words here, where the day around it is not in sight to say why the
   * ones it last had no longer stand.
   */
  const waiting = day.waiting?.stops.has(stopId) === true;
  const when = waiting
    ? `${dayName} · working out the times`
    : stop.arrival === null || stop.departure === null
      ? `${dayName} · time not known`
      : `${dayName} · arrive ${formatDayTime(stop.arrival)}, leave ${formatDayTime(stop.departure)}`;

  const write = (change: () => Promise<{ readonly error: string | null }>): void => {
    startWriting(async () => {
      setError((await change()).error);
    });
  };

  /**
   * A move is made as it is pressed, so the pills are there for the next one
   * at once, and the stop can be taken three places up in three presses. A
   * refusal, when it comes, is said under them, and by the planner if the
   * sheet has been put away meanwhile.
   */
  const moved = (asked: Promise<EditOutcome>): void => {
    setError(null);
    void asked.then((outcome) => {
      if (here.current) {
        setError(outcome.error);
      } else if (outcome.error !== null) {
        onRefused(outcome.error);
      }
    });
  };

  const move = (toPosition: number): void => {
    if (actions !== null) {
      moved(actions.moveStop({ stopId, toPosition }));
    }
  };

  /**
   * To the end of another day, as a stop let go on a day in a desk's strip
   * goes. The sheet stays on the stop, which is now on that day, and says so.
   */
  const moveTo = (other: DayPlan): void => {
    if (actions !== null) {
      moved(
        actions.moveStopToDay({ stopId, dayId: other.id, toPosition: other.stops.length }),
      );
    }
  };

  /** Whether a desk draws anything here: one of the two ways of moving the stop. */
  const movable = actions !== null && (day.plan.stops.length > 1 || days.length > 1);

  /**
   * What a moving pill says while a pointer is on it: where a press would
   * take the stop, and nothing once the pointer leaves. Said again as the
   * pointer moves over it, so a pill still under the pointer once a move is
   * done says where it would take the stop from its new place. A pill that
   * cannot be pressed says nothing, and nor does a finger. Pressing takes the
   * aim back first, since the pill pressed, a day's above all, can leave the
   * row without the pointer ever leaving it.
   */
  const aiming = (aim: MoveAim, pressable: boolean) => {
    const say = (event: PointerEvent<HTMLButtonElement>): void => {
      if (pressable && event.pointerType !== "touch") {
        onAim(aim);
      }
    };
    return {
      onPointerEnter: say,
      onPointerMove: say,
      onPointerLeave: () => {
        onAim(null);
      },
    };
  };

  return (
    <div className={`flex flex-col gap-4 ${movable ? "" : "lg:hidden"}`}>
      <ul className="flex flex-col gap-3 lg:hidden">
        {hours === null ? null : (
          <li className={ROW}>
            <ClockIcon size={16} strokeWidth={2.75} className="mt-[3px] shrink-0 text-terracotta" />
            {hours}
          </li>
        )}
        <li className={ROW}>
          <CalendarIcon size={16} strokeWidth={2.75} className="mt-[3px] shrink-0 text-terracotta" />
          {when}
        </li>
        {actions === null ? (
          <li className={ROW}>
            <ClockIcon size={16} strokeWidth={2.75} className="mt-[3px] shrink-0 text-terracotta" />
            {`Stay for ${formatDuration(stop.stayMinutes)}`}
          </li>
        ) : null}
      </ul>

      {/* The note and the stay are changed on a desk's card. */}
      <div className="lg:hidden">
        <StopNote
          placeName={stop.placeName}
          note={planned.note}
          onSave={
            actions === null
              ? null
              : (note) => {
                  write(() => actions.setNote({ stopId, note }));
                }
          }
          // As wide as the sheet, a finger's row rather than the words' width.
          offerClassName="min-h-10 self-stretch"
        />
      </div>

      {actions === null ? null : (
        <div className="lg:hidden">
          <StayStepper
            placeName={stop.placeName}
            value={stop.stayMinutes}
            onChoose={(stayMinutes) => {
              write(() => actions.setStay({ stopId, stayMinutes }));
            }}
          />
        </div>
      )}

      {/* Headed as the other days are under it, so the two ways of moving
          the stop read as a pair: within this day, and to another one. */}
      {actions === null || day.plan.stops.length < 2 ? null : (
        <div className="flex flex-col gap-2" aria-busy={waiting}>
          <p className="text-body font-bold text-ink">Move within this day</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={index === 0}
              {...aiming({ kind: "place", toPosition: index - 1 }, index > 0)}
              onClick={() => {
                onAim(null);
                move(index - 1);
              }}
              className={MOVE}
            >
              <ChevronUpIcon size={15} strokeWidth={2.75} />
              Move earlier
            </button>
            <button
              type="button"
              disabled={index === day.plan.stops.length - 1}
              {...aiming(
                { kind: "place", toPosition: index + 1 },
                index < day.plan.stops.length - 1,
              )}
              onClick={() => {
                onAim(null);
                move(index + 1);
              }}
              className={MOVE}
            >
              <ChevronDownIcon size={15} strokeWidth={2.75} />
              Move later
            </button>
          </div>
        </div>
      )}

      {/* The other days, as the map's foot names them, in a row that runs to
          the sheet's edges and scrolls sideways on a trip too long for it, as
          the sheet's strip of photos does.

          Measured for its own line along its foot, as that strip is. Left
          unmeasured, it had no line of its own to draw, and under the pointer
          it drew the sheet's instead, borrowed with the sheet's measurements:
          a short upright bar down its right end, beside the sheet's own. On a
          phone it draws no line, as it never has. */}
      {actions === null || days.length < 2 ? null : (
        <div className="flex flex-col gap-2" aria-busy={waiting}>
          <p className="text-body font-bold text-ink">Move to another day</p>
          <div
            ref={watchDays}
            className="scroll-line scroll-shy -mx-6 flex gap-2 overflow-x-auto px-6 pb-[6px] max-lg:[--bar-ink:transparent]"
          >
            {days.map((other, at) =>
              at === dayIndex ? null : (
                <button
                  key={other.id}
                  type="button"
                  {...aiming({ kind: "day", dayId: other.id }, true)}
                  onClick={() => {
                    onAim(null);
                    moveTo(other);
                  }}
                  aria-label={`Move to Day ${String(at + 1)}, ${formatDayDate(other.date)}`}
                  className={DAY_CHIP}
                >
                  {`Day ${String(at + 1)} · ${formatDayTab(other.date)}`}
                </button>
              ),
            )}
          </div>
        </div>
      )}

      <Unfolding value={error} gap={16}>
        {(words) => (
          <Notice role="alert" size="meta">
            {words}
          </Notice>
        )}
      </Unfolding>
    </div>
  );
}
