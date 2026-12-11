"use client";

import type { MouseEvent, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Conflict } from "@/core/model/conflict";
import { conflictsAtStop } from "@/core/model/conflict";
import type { DayEndpoint, DayPlan } from "@/core/model/day";
import type { ComputedDay, ComputedStop } from "@/core/time/compute-day";
import { formatClock } from "@/core/time/minutes";
import type { FoldWay } from "@/ui/fold";
import { Fold, Unfolding } from "@/ui/fold";
import { NoteIcon, PlusIcon, SearchIcon } from "@/ui/icons";
import { useFoldingList, useFoldingValue } from "@/ui/use-folding";
import type { PlannedDay } from "../compute-trip";
import { ConflictNotices } from "../conflict-notice";
import type { DayActions } from "../day-actions";
import { ENDS, MARKS } from "../day-ends";
import type { EndpointRef } from "../day-itinerary";
import { formatDayDate } from "../format-day-date";
import { formatDayTime } from "../format-day-time";
import { LeaveAt } from "../leave-at";
import { LAST_KNOWN } from "../leg-marks";
import type { Waiting } from "../unsaved/shown-days";
import { useMoveRefusal } from "../unsaved/use-refusal";
import { Notice } from "@/ui/notice";
import { TimelineLeg, TimelineLegWaiting } from "./timeline-leg";
import type { StopCarry } from "./use-stop-carry";
import { useStopCarry } from "./use-stop-carry";

interface DayTimelineProps {
  readonly day: DayPlan;
  readonly computed: ComputedDay;
  /** Every leg with the ways of covering it. In the computed legs' order. */
  readonly legs: PlannedDay["legs"];
  /** What on the day is still being worked out after a change to it, or undefined for nothing. */
  readonly waiting: Waiting | undefined;
  /** A stop opened to see what the place is like, and to change it there. */
  readonly onOpenStop: (stopId: string) => void;
  /** One end of the day opened the same way. */
  readonly onOpenEndpoint: (endpoint: EndpointRef) => void;
  /** Null for a reader who holds no edit token. */
  readonly actions: DayActions | null;
  /** Takes the traveller to the search for the next place. Null for a reader who cannot edit. */
  readonly onFindPlace: (() => void) | null;
  /** Takes the traveller to the same search for one end of the day. Null for a reader who cannot edit. */
  readonly onFindEnd: ((which: "start" | "end") => void) | null;
  /**
   * Tells the planner a stop has been picked up to go to another day, or put
   * back. Null when no stop can go anywhere: for a reader, and on a trip of
   * one day.
   */
  readonly onCarry: ((stopId: string | null) => void) | null;
  /** The last stop let go on another day, which goes from this one as the stop being carried. */
  readonly sentAway: string | null;
  /** Whether the day is changing places with another, and waiting on its times for its new date. */
  readonly rearranging: boolean;
}

/** What the day does at each end, read out before the place's name. */
function endVerb(which: "start" | "end", day: DayPlan): string {
  if (which === "start") {
    return "Leave";
  }
  const back = day.start !== null && day.end !== null && day.start.place.id === day.end.place.id;
  return back ? "Back at" : "Finish at";
}

/**
 * The column a time stands in, on every line of a phone's day that has one: a
 * stop's block of times, the next place's, and an end's pill. Each starts it
 * 10px in and puts the words 14px after it, so the day's times stand in one
 * column and its names in another. 74px is the pill that sets when the day
 * leaves, the widest thing ever put in it, with the time bold at the place
 * step as every time on the day is.
 */
const TIME_COLUMN = "min-w-[74px]";

/**
 * The shape both of an end's pills share: 48px tall and rounded to half that,
 * so one line is a pill and a name long enough for two makes a card with the
 * same round ends.
 */
const END_PILL = "relative flex min-h-12 w-full items-center rounded-[24px] text-left";

/**
 * An end of the day that is there, as the phone's day design draws it: a pill
 * of sage 200 with no glyph on it, when the day passes the end at its left in
 * sage 800, bold at the place step as every time on the day is, and the
 * place's name after it in sage 900, in the display face at the anchor step,
 * a step under a stop's name, with its address under it at the small step in
 * sage 800, as a stop's address is under its name. The time stands in the
 * day's column of times and the name where a stop's name starts, so the day's
 * times stand in one column and its names in another, ends and stops alike. At
 * the start the time is when the day leaves, which for someone who may edit is
 * the time and chevron that set it, with no edge, in the same column.
 *
 * What the day does there, "Leave", "Finish at", "Back at", is read out before
 * the name rather than drawn. The whole pill opens the place, where the end is
 * changed for another or taken off the day: on a phone the day is read here
 * and changed there. Under a pointer an edge of sage 600 at 55 percent comes
 * round it, as round a desk's row.
 */
function EndPill({
  which,
  day,
  endpoint,
  time,
  waiting,
  setTime,
  onOpen,
}: {
  readonly which: "start" | "end";
  readonly day: DayPlan;
  readonly endpoint: DayEndpoint;
  /** When the day passes this end, or null when that could not be worked out. */
  readonly time: string | null;
  /** Whether that time is the last one known, and being worked out again. */
  readonly waiting: boolean;
  /** Sets the time rather than reading it; null wherever it is only read. */
  readonly setTime: ReactNode;
  readonly onOpen: (endpoint: EndpointRef) => void;
}) {
  return (
    /* The edge is a pixel of the padding a stop card has, so the column of
       times starts 10px in, where a stop's block does. */
    <div
      className={`${END_PILL} gap-3.5 border border-transparent bg-sage-200 py-2 pr-4 pl-[9px] hover:border-sage-600/55`}
    >
      {/* Over the button's reach when it holds the pill that sets the time,
          so that pill is pressed and not the place behind it. */}
      <div
        className={`flex ${TIME_COLUMN} shrink-0 justify-center ${setTime === null ? "" : "relative z-[1]"}`}
      >
        {setTime ??
          (time === null ? null : (
            <p
              className={`text-place/none font-bold whitespace-nowrap text-sage-800 tabular-nums ${
                waiting ? LAST_KNOWN : ""
              }`}
            >
              {time}
            </p>
          ))}
      </div>
      <button
        type="button"
        onClick={() => {
          onOpen({ dayId: day.id, which, placeId: endpoint.place.id });
        }}
        className="flex min-w-0 flex-1 flex-col gap-1 text-left after:absolute after:-inset-px after:rounded-[24px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-terracotta"
      >
        <span className="font-display text-anchor break-words text-sage-900">
          <span className="sr-only">{`${endVerb(which, day)} `}</span>
          {endpoint.place.name}
        </span>
        {endpoint.place.address === null ? null : (
          <span className="text-small break-words text-sage-800">{endpoint.place.address}</span>
        )}
      </button>
    </div>
  );
}

/**
 * An end of the day not there yet, offered to someone who may edit: the same
 * pill drawn dashed, 1.5px of sage 400 on paper, the end's disc in sage 200
 * with its glyph in sage 700, the house where the day would set out or the
 * flag where it would finish, its middle 24px in, on the thread, as a leg's
 * disc's is; then the end it offers in bold sage 800, and a plus in sage 600
 * at the right end. It takes them to the search on the map, as "Add a place"
 * does, which finds the end as it finds a place.
 */
function EndOffer({
  which,
  onFind,
}: {
  readonly which: "start" | "end";
  readonly onFind: () => void;
}) {
  const Mark = MARKS[which];
  return (
    <button
      type="button"
      onClick={onFind}
      className={`${END_PILL} gap-3 border-[1.5px] border-dashed border-sage-400 bg-paper py-[6.5px] pr-5 pl-[6.5px] hover:border-sage-600 hover:bg-paper-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta`}
    >
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-pill bg-sage-200 text-sage-700"
      >
        <Mark size={14} strokeWidth={2.75} />
      </span>
      <span className="min-w-0 flex-1 text-place/none font-bold text-sage-800">
        {ENDS[which].add}
      </span>
      <PlusIcon size={16} strokeWidth={2.75} className="shrink-0 text-sage-600" />
    </button>
  );
}

/**
 * How a stop's card stands while a stop is carried on the day: as it always
 * is; offered as somewhere to let the carried stop go; the one under the
 * finger, where letting go puts it; the carried stop's own place, which the
 * card keeps with nothing on it; or the picture of the carried stop, drawn
 * wherever the finger has taken it.
 */
type StopLook = "rest" | "offered" | "over" | "left" | "picture";

/**
 * A card's ground and edges in each look. Offered, dashed in the dashed
 * outlines' own ink, and under the finger dashed in the accent over the step
 * a card takes under a pointer, as a day in the strip is offered to a carried
 * stop, so a place in the day and a day are offered alike. The carried stop's
 * own place keeps its raised paper and shadow with nothing on it, the empty
 * card a carried day leaves in the strip. Its picture is lifted onto the
 * shadow of what floats; how faint it is is the picture's frame's to say.
 */
const STOP_LOOK: Readonly<Record<StopLook, string>> = {
  rest: "bg-paper-raised shadow-sm hover:bg-paper-sunken",
  offered:
    "bg-paper-raised shadow-sm outline-[1.5px] outline-offset-2 outline-dashed outline-rule-strong",
  over: "bg-paper-sunken shadow-sm outline-2 outline-offset-2 outline-dashed outline-terracotta",
  left: "bg-paper-raised shadow-sm *:opacity-0",
  picture: "bg-paper-raised shadow-md",
};

/** What a stop's card answers a press with while stops can be carried. */
type StopHandlers = ReturnType<StopCarry["handlers"]>;

/**
 * A stop, as the phone's day design draws it: a card of raised paper at the
 * row radius under the small shadow, full width, with no number on it. At its
 * left, on a block of terracotta 100 as tall as the card less its padding,
 * when the stop is reached in bold terracotta 800 over when it is left, "to
 * 10:14", smaller in terracotta 700; then the place's name in the display face
 * over its address in neutral 700. With no start point, for someone who may
 * edit, the first stop's arrival is when the day leaves, and the time and
 * chevron that set it stand in the block in place of the time. While its times
 * are being worked out again they are the last ones known, faint, and a stop
 * just put on the day keeps the block for them with nothing on it yet.
 *
 * The whole card is one button that opens the place, where the stay, the note
 * and the stop's place in the day are changed and the stop is taken off: on a
 * phone the day is read here and changed there. What the day has to say about
 * the stop stays on the card under the words, a conflict with its numbers in
 * it, and the note for whoever is travelling.
 *
 * Held, as a day in the strip is held, it is carried along the day or onto
 * another day (see useStopCarry). Drawn as its picture, it is the same card
 * with nothing to press and nothing read out.
 */
function TimelineStop({
  position,
  stop,
  waiting,
  address,
  note,
  conflicts,
  refused,
  leaveAt,
  at,
  look,
  holdable,
  handlers,
  onOpen,
}: {
  /** Its number in the day, counted from one, read out before its name. */
  readonly position: number;
  readonly stop: ComputedStop;
  /** Whether its times are still being worked out after a change to the day. */
  readonly waiting: boolean;
  readonly address: string | null;
  readonly note: string | null;
  readonly conflicts: readonly Conflict[];
  /** Why the stop, carried along its day, went back to where it was, or null. */
  readonly refused: string | null;
  /**
   * What sets the day's leaving time, in place of this stop's arrival: the
   * first stop of a day with no start point, whose arrival is when the day
   * leaves, for someone who may edit. Null on every other stop.
   */
  readonly leaveAt: ReactNode;
  /** Its place in the day as shown, by which a carried stop finds it. Null for the picture. */
  readonly at: number | null;
  readonly look: StopLook;
  /** Whether it can be held and carried, which keeps the phone's own long press, its menu and the words it would pick out, from answering instead. */
  readonly holdable: boolean;
  readonly handlers: StopHandlers;
  /** Opens the place. Null for the picture, which opens nothing. */
  readonly onOpen: ((event: MouseEvent<HTMLButtonElement>) => void) | null;
}) {
  const card = useRef<HTMLDivElement | null>(null);
  /**
   * Sent back by a move that was refused, it is brought into sight, since a
   * stop carried far went back to a part of the day the page had left. Over
   * the bar of views, with room for the reason that unfolds at its foot.
   */
  useEffect(() => {
    if (refused !== null) {
      card.current?.scrollIntoView({ block: "nearest" });
    }
  }, [refused]);

  const times = leaveAt !== null || stop.arrival !== null || waiting;
  const words = (
    <>
      <span className="sr-only">{`Stop ${String(position)}, `}</span>
      <span className="font-display text-lead break-words text-ink">{stop.placeName}</span>
      {address === null ? null : (
        <span className="text-small break-words text-neutral-700">{address}</span>
      )}
    </>
  );
  return (
    <div
      ref={card}
      data-stop-at={at ?? undefined}
      aria-hidden={look === "picture" ? true : undefined}
      className={`relative flex gap-3.5 rounded-row py-2 pr-4 pl-2.5 ${
        holdable ? "select-none [-webkit-touch-callout:none]" : ""
      } ${refused === null ? "" : "scroll-mb-[160px]"} ${STOP_LOOK[look]}`}
    >
      {times ? (
        /* Over the button's reach only when it holds the pill that sets the
           time; otherwise a press on the times opens the place too. That
           control, the time and its chevron, is as wide as the block, so the
           block keeps 2px either side of it rather than 8, and stands within
           3px of the others' width, the names beside them on one edge. */
        <div
          className={`flex ${TIME_COLUMN} shrink-0 flex-col items-center justify-center gap-1 rounded-chip bg-terracotta-100 py-2.5 text-center tabular-nums ${
            leaveAt === null ? "px-2" : "relative z-[1] px-0.5"
          }`}
        >
          {leaveAt ??
            (stop.arrival === null ? null : (
              <p
                className={`text-place/none font-bold text-terracotta-800 ${waiting ? LAST_KNOWN : ""}`}
              >
                {formatDayTime(stop.arrival)}
              </p>
            ))}
          {stop.departure === null ? null : (
            <p
              className={`text-meta/none font-semibold whitespace-nowrap text-terracotta-700 ${
                waiting ? LAST_KNOWN : ""
              }`}
            >
              {`to ${formatDayTime(stop.departure)}`}
            </p>
          )}
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 py-1.5">
        {onOpen === null ? (
          <div className="flex flex-col gap-1">{words}</div>
        ) : (
          <button
            type="button"
            {...handlers}
            onClick={onOpen}
            className="flex flex-col gap-1 text-left after:absolute after:inset-0 after:rounded-row focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-terracotta"
          >
            {words}
          </button>
        )}
        <ConflictNotices stopId={stop.stopId} conflicts={conflicts} gap={8} waiting={waiting} />
        <Unfolding value={refused} gap={8}>
          {(words) => <Notice role="alert">{words}</Notice>}
        </Unfolding>
        {note === null ? null : (
          <p className="flex items-start gap-[6px] text-small whitespace-pre-line text-neutral-700">
            <NoteIcon size={13} className="mt-[3px] shrink-0" />
            <span className="sr-only">Note: </span>
            {note}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * The next place, after the last stop, for someone who may edit, laid out as
 * a stop's card is, so it reads as the slot the next stop would take: the
 * card's shape and padding, terracotta 100 inside a 1.5px dashed edge of
 * terracotta 400, flat where a stop's card is raised. At its left a stop's
 * block of times, in terracotta 200 so it shows on the 100 around it, "from"
 * over when the last stop is left, which is when the way to the next place
 * would begin, as the foot of a desk's last card says it; then, where a
 * stop's name stands, "Add a place" in bold terracotta 700, with a plus in the
 * same at the card's right end. The border is outside a stop card's padding,
 * so the block and the words stand on the stops' own edges. Under a pointer
 * the dash takes the whole accent.
 */
function NextPlace({
  number,
  after,
  from,
  waiting,
  onFind,
}: {
  /** The number the next stop would get. */
  readonly number: number;
  /** The stop it would come after, and when that stop is left, when both are known. */
  readonly after: string | null;
  readonly from: string | null;
  /** Whether that time is still being worked out, and faint or not there yet. */
  readonly waiting: boolean;
  readonly onFind: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onFind}
      // Its words begin with everything it shows, in the order it is read,
      // so voice control finds it by what is on it and a screen reader says
      // what is seen: "Add a place from 10:38".
      aria-label={
        from === null || after === null || waiting
          ? `Add a place as stop ${String(number)}`
          : `Add a place from ${from}, as stop ${String(number)}, after leaving ${after}`
      }
      className="relative flex w-full gap-3.5 rounded-row border-[1.5px] border-dashed border-terracotta-400 bg-terracotta-100 py-[6.5px] pr-[14.5px] pl-[8.5px] text-left hover:border-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
    >
      {/* First in the page, as it is first in the button's name; drawn after
          the time, which goes to the left by its order. The spaces between
          the parts are for anything reading the words, not for the eye. */}
      <span
        aria-hidden="true"
        className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 text-place/none font-bold text-terracotta-700"
      >
        Add a place
        <PlusIcon size={16} strokeWidth={2.75} className="ml-auto shrink-0" />
      </span>{" "}
      {from === null && !waiting ? null : (
        <span
          aria-hidden="true"
          className={`order-first flex ${TIME_COLUMN} shrink-0 flex-col items-center justify-center gap-1 rounded-chip bg-terracotta-200 px-2 py-2.5 text-center tabular-nums`}
        >
          {from === null ? null : (
            <>
              <span className="text-meta/none font-semibold text-terracotta-700">from</span>{" "}
              <span
                className={`text-place/none font-bold text-terracotta-800 ${waiting ? LAST_KNOWN : ""}`}
              >
                {from}
              </span>
            </>
          )}
        </span>
      )}
    </button>
  );
}

/**
 * A day with no stops, between its ends, as a desk's empty day is: no card,
 * the day's thread dashed in the accent where its stops will hang (drawn with
 * the day's thread, below), and beside it, on the edge an end's offer starts
 * its words on, "Nothing planned for Wed, 2 Dec yet" in the display face at
 * the title step, where places come from at the body step in ink-muted, and
 * for someone who may edit the way to the search, the one thing to do: the
 * accent's solid pill with a magnifier and "Find a place". The ends keep the
 * twelve every line keeps from the next, and the words keep eighteen more
 * inside, thirty in all, as on a desk.
 */
function NothingPlanned({
  dayName,
  onFindPlace,
}: {
  /** The day as the tabs name it, so the heading says which day is empty. */
  readonly dayName: string;
  readonly onFindPlace: (() => void) | null;
}) {
  return (
    <div className="ml-[52px] flex flex-col items-start py-[18px]">
      <h2 className="font-display text-title text-balance text-ink">
        Nothing planned for {dayName} yet
      </h2>
      <p className="mt-[6px] max-w-[38ch] text-body text-pretty text-ink-muted">
        Search for a place, have a look at it, and add it to the day.
      </p>
      {onFindPlace === null ? null : (
        <button
          type="button"
          onClick={onFindPlace}
          className="mt-[14px] flex h-10 items-center gap-2 rounded-pill bg-terracotta px-5 text-small/none font-semibold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
        >
          <SearchIcon size={14} strokeWidth={2.75} />
          Find a place
        </button>
      )}
    </div>
  );
}

/**
 * One thing down the day. A leg carries its own room above and below; two
 * things that do not are set apart by `gap`, twelve unless said otherwise.
 */
interface Line {
  readonly key: string;
  readonly node: ReactNode;
  readonly roomy: boolean;
  readonly gap?: string;
  /** Unfolding as it arrives or folding away as it goes, and what to tell once it has; still otherwise. */
  readonly fold?: FoldWay | null;
  readonly onFolded?: (way: FoldWay) => void;
}

/**
 * The day as a phone reads it, top to bottom, as the phone's day design draws
 * it: where it starts if it starts anywhere, every leg and every stop in
 * order, and where it ends if it ends anywhere, one column the window's
 * width. A dotted thread runs down the left of it behind everything, its
 * middle 24px in, through the legs' discs and an offered end's, and shows in
 * the room between the cards. After the last stop, for someone who may edit,
 * the next place, which is where a place found in the search goes.
 *
 * A desk draws the same day in day-itinerary, with every control on its
 * cards; the two are the same day and the same actions, laid out for the room
 * each has.
 */
export function DayTimeline({
  day,
  computed,
  legs,
  waiting,
  onOpenStop,
  onOpenEndpoint,
  actions,
  onFindPlace,
  onFindEnd,
  onCarry,
  sentAway,
  rearranging,
}: DayTimelineProps) {
  const dayRef = useRef<HTMLDivElement | null>(null);
  /** Why the last stop moved along the day went back, said on its own card. */
  const moves = useMoveRefusal(day.id, dayRef);
  /**
   * Puts the stop carried in another place in the day, the stops between
   * closing up, as on a desk: on the screen at once, and ready for the next.
   * If it is refused, the day is back as it was before this hears of it, so
   * the card it is said on is where it will stay by the time it is brought
   * into sight.
   */
  const move = (stopId: string, to: number): void => {
    actions?.moveStop({ stopId, toPosition: to }, moves.asked(stopId));
  };

  /**
   * A stop can be picked up by someone who may edit, when there is somewhere
   * for it to go: another place in the day, or another day. Not while the day
   * itself is changing places with another.
   */
  const ready =
    actions !== null && !rearranging && (computed.stops.length > 1 || onCarry !== null);
  const carry = useStopCarry({
    day: dayRef,
    stopIds: computed.stops.map((stop) => stop.stopId),
    drawn: computed,
    ready,
    onCarry,
    onMove: move,
  });
  const lifted = carry.carried;
  /**
   * When the day leaves, set where that time shows: on the start point's
   * time when the day has one, and otherwise on the first stop's arrival.
   * Keyed by the day, so a time half chosen on one day is not carried to the
   * next. Its picker hangs from its left, into the window. The time and its
   * chevron with no edge, in sage on the start's sage pill, where its time is
   * the colour the end's time is, and in the accent on a stop's terracotta
   * block.
   */
  const leaveAt =
    actions === null ? null : (
      <LeaveAt
        key={day.id}
        value={day.startAtMinutes}
        clock={formatClock(computed.begins.minutesFromMidnight)}
        onChoose={(startAtMinutes, answer) => {
          actions.setDayStart({ startAtMinutes }, answer);
        }}
        align="left"
        look={day.start === null ? "stop" : "start"}
      />
    );

  const stops = new Map(day.stops.map((stop) => [stop.id, stop]));
  /** With no start point the first stop has no leg arriving at it. */
  const legOffset = day.start === null ? -1 : 0;
  const legToEnd = day.end === null ? undefined : computed.legs[computed.legs.length - 1];
  const plannedToEnd = legToEnd === undefined ? undefined : legs[legToEnd.index];
  const changeLeg = actions === null ? null : actions.changeLegMode;
  /** The last stop on the day, which the next one would come after. */
  const last = computed.stops[computed.stops.length - 1];
  /** When the way on to the next place would begin: when the last stop is left. */
  const onFrom = last === undefined || last.departure === null ? null : formatDayTime(last.departure);

  const lines: Line[] = [];

  if (day.start !== null) {
    lines.push({
      key: "start",
      roomy: false,
      node: (
        <EndPill
          which="start"
          day={day}
          endpoint={day.start}
          time={formatClock(computed.begins.minutesFromMidnight)}
          waiting={false}
          setTime={leaveAt}
          onOpen={onOpenEndpoint}
        />
      ),
    });
  } else if (onFindEnd !== null) {
    lines.push({
      key: "start",
      roomy: false,
      node: (
        <EndOffer
          which="start"
          onFind={() => {
            onFindEnd("start");
          }}
        />
      ),
    });
  }

  /**
   * What the day says with nothing on it, folding away as a first stop
   * unfolds in its place and unfolding as the last one folds away. Another
   * day opened is drawn as it is.
   */
  const nothing = useFoldingValue(day.stops.length === 0 ? formatDayDate(day.date) : null, day.id);
  if (nothing.shown !== null) {
    lines.push({
      key: "nothing",
      roomy: false,
      fold: nothing.fold,
      onFolded: nothing.done,
      node: <NothingPlanned dayName={nothing.shown} onFindPlace={onFindPlace} />,
    });
  }

  /** What a stop's card says, the same on the card and on the picture of it being carried. */
  const faceOf = (stop: ComputedStop) => {
    const plan = stops.get(stop.stopId);
    return {
      stop,
      waiting: waiting?.stops.has(stop.stopId) === true,
      address: plan?.place.address ?? null,
      note: plan?.note ?? null,
      conflicts: conflictsAtStop(computed.conflicts, stop.stopId),
    };
  };

  /**
   * Each stop as the day draws it, with the leg that comes to it: what its
   * card and its leg say, kept for a stop taken off the day so it is drawn
   * as it last was while it folds away. A stop added unfolds into the day,
   * its leg with it, and a stop taken off folds away, rather than either
   * appearing or going in one frame and moving the rest of the day at once.
   * In the order the day is in on the screen, which is the one a stop was just
   * let go in, whether or not the server has it yet.
   */
  const stopRows = computed.stops.map((stop, index) => {
    const leg = computed.legs[index + legOffset];
    return {
      stop,
      index,
      leg,
      legWaiting: leg !== undefined && waiting?.legs.has(leg.index) === true,
      legRetimed: leg !== undefined && waiting?.retimed.has(leg.index) === true,
      planned: leg === undefined ? undefined : legs[leg.index],
      face: faceOf(stop),
    };
  });
  const folding = useFoldingList(stopRows, (row) => row.stop.stopId, day.id, computed);

  for (const { key, item: row, fold } of folding.rows) {
    const onFolded = (way: FoldWay): void => {
      folding.done(key, way);
    };
    if (row.leg !== undefined && row.planned !== undefined) {
      // Named for the stop it comes to, so it arrives and goes with it.
      lines.push({
        key: `leg-to-${key}`,
        roomy: true,
        fold,
        onFolded,
        node: row.legWaiting ? (
          <TimelineLegWaiting />
        ) : (
          <TimelineLeg
            leg={row.leg}
            planned={row.planned}
            retimed={row.legRetimed}
            onChange={changeLeg}
          />
        ),
      });
    }
    /* A stop on its way off the day is drawn as it was left: as nothing in
       particular, or as the place a carried stop left empty if that is where
       it went. It is no place a stop can be carried to. */
    const going = fold === "out";
    const look: StopLook = going
      ? key === sentAway
        ? "left"
        : "rest"
      : lifted === null
        ? "rest"
        : lifted.index === row.index
          ? "left"
          : lifted.over === row.index
            ? "over"
            : "offered";
    lines.push({
      key,
      roomy: false,
      fold,
      onFolded,
      node: (
        <TimelineStop
          position={row.index + 1}
          {...row.face}
          refused={moves.refused?.stopId === key ? moves.refused.words : null}
          leaveAt={!going && row.index === 0 && day.start === null ? leaveAt : null}
          at={going ? null : row.index}
          look={look}
          holdable={ready}
          handlers={carry.handlers(row.index)}
          // A press that carried the stop somewhere opens nothing.
          onOpen={(event) => {
            if (!carry.carriedClick(event)) {
              onOpenStop(key);
            }
          }}
        />
      ),
    });
  }
  /** The stop being carried, for its picture, drawn wherever the finger has taken it. */
  const carriedStop = lifted === null ? undefined : computed.stops[lifted.index];

  /** The next place, unfolding under a first stop as it arrives and folding away with the last. */
  const next = useFoldingValue(onFindPlace !== null && day.stops.length > 0 ? "next" : null, day.id);
  if (onFindPlace !== null && next.shown !== null) {
    lines.push({
      key: "next",
      roomy: false,
      gap: "mt-4",
      fold: next.fold,
      onFolded: next.done,
      node: (
        <NextPlace
          number={day.stops.length + 1}
          after={last?.placeName ?? null}
          from={onFrom}
          waiting={last !== undefined && waiting?.stops.has(last.stopId) === true}
          onFind={onFindPlace}
        />
      ),
    });
  }

  if (legToEnd !== undefined && plannedToEnd !== undefined) {
    lines.push({
      // By its day, so why a way was turned away is never carried to the next.
      key: `leg-to-end-${day.id}`,
      roomy: true,
      node:
        waiting?.legs.has(legToEnd.index) === true ? (
          <TimelineLegWaiting />
        ) : (
          <TimelineLeg
            leg={legToEnd}
            planned={plannedToEnd}
            retimed={waiting?.retimed.has(legToEnd.index) === true}
            onChange={changeLeg}
          />
        ),
    });
  }

  if (day.end !== null) {
    lines.push({
      key: "end",
      roomy: false,
      node: (
        <EndPill
          which="end"
          day={day}
          endpoint={day.end}
          time={computed.ends === null ? null : formatDayTime(computed.ends)}
          waiting={waiting?.end === true}
          setTime={null}
          onOpen={onOpenEndpoint}
        />
      ),
    });
  } else if (onFindEnd !== null) {
    lines.push({
      key: "end",
      roomy: false,
      gap: "mt-2.5",
      node: (
        <EndOffer
          which="end"
          onFind={() => {
            onFindEnd("end");
          }}
        />
      ),
    });
  }

  return (
    <>
      {/* Faded while the day changes places with another, under the line a
          desk says it with: every time on it is the other date's until the
          new ones arrive. After any other change, what is still being worked
          out says so for itself, as on a desk. */}
      <div
        ref={dayRef}
        className={`relative ${rearranging ? "opacity-55" : ""}`}
        aria-busy={rearranging || waiting !== undefined}
      >
        {/* From the first thing's middle to the last's, behind them all: every
            card and pill is opaque, so the thread shows only in the room
            between them and through the legs, whose discs stand on it. On a
            day with nothing planned yet it is the line a desk's empty day
            waits with, dashed closer in the accent, from one end to the
            other beside the words that say so: waiting for its first stop
            rather than joining two. */}
        <span
          aria-hidden="true"
          className={`${day.stops.length === 0 ? "thread-waiting" : "thread"} absolute top-6 bottom-6 left-[23px]`}
        />
        {lines.map((line, at) => {
          const before = lines[at - 1];
          const apart = before !== undefined && !before.roomy && !line.roomy;
          // The room over a line is its own, so it folds with it.
          return (
            <Fold key={line.key} fold={line.fold ?? null} onDone={line.onFolded}>
              <div className={apart ? (line.gap ?? "mt-3") : undefined}>{line.node}</div>
            </Fold>
          );
        })}
      </div>
      {rearranging ? (
        <p className="mt-3 px-[6px] text-micro text-ink-muted">Working out the new times.</p>
      ) : null}

      {/* The carried stop's picture, over everything on the page wherever
          the finger has taken it, so neither the day nor the strip cuts it
          off, as a carried day's is: the same card at the same width, at
          half strength so what it is over shows through it, and at a
          quarter over the strip, since it is as wide as the strip and its
          words crossed the days' at half. For the eye only; the finger goes
          through it to whatever is under it. */}
      {lifted === null || carriedStop === undefined
        ? null
        : createPortal(
            <div
              className={`pointer-events-none fixed z-50 ${lifted.overStrip ? "opacity-25" : "opacity-50"}`}
              style={{ left: lifted.left, top: lifted.top, width: lifted.width }}
            >
              <TimelineStop
                position={lifted.index + 1}
                {...faceOf(carriedStop)}
                refused={null}
                leaveAt={null}
                at={null}
                look="picture"
                holdable={false}
                handlers={{}}
                onOpen={null}
              />
            </div>,
            document.body,
          )}
    </>
  );
}
