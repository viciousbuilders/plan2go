"use client";

import { useEffect, useRef, useState } from "react";
import { conflictsAtStop } from "@/core/model/conflict";
import type { DayEndpoint, DayId, DayPlan } from "@/core/model/day";
import type { PlaceId } from "@/core/model/place";
import type { ComputedDay } from "@/core/time/compute-day";
import { formatClock } from "@/core/time/minutes";
import { Fold } from "@/ui/fold";
import { ClockIcon, CloseIcon, PencilIcon, PlusIcon } from "@/ui/icons";
import { useFoldingList, useFoldingValue } from "@/ui/use-folding";
import type { PlannedDay } from "./compute-trip";
import type { DayActions } from "./day-actions";
import { useDayDrop } from "./day-drop";
import { ENDS, MARKS, nearestPoint, useEndEdit } from "./day-ends";
import { EmptyDay } from "./empty-day";
import { EndpointPicker } from "./endpoint-picker";
import { formatDayDate } from "./format-day-date";
import { hoursOn } from "./format-opening-hours";
import { LeaveAt } from "./leave-at";
import { LAST_KNOWN } from "./leg-marks";
import { LegRow, LegRowWaiting } from "./leg-row";
import { AboutPlaceButton, StopCard, TOOL, TOOL_GLYPH, useOnControl } from "./stop-card";
import type { Waiting } from "./unsaved/shown-days";
import { useMoveRefusal } from "./unsaved/use-refusal";
import { Notice } from "@/ui/notice";
import { Unfolding } from "@/ui/fold";

/**
 * One end of one day, said well enough to be found again after the trip has
 * been re-read. The place is part of it: an end that has been moved to another
 * place is not the end that was opened, any more than a stop taken off the
 * day is, and whatever was opened on it should know to close.
 */
export interface EndpointRef {
  readonly dayId: DayId;
  readonly which: "start" | "end";
  readonly placeId: PlaceId;
}

interface DayItineraryProps {
  readonly day: DayPlan;
  readonly computed: ComputedDay;
  /** Every leg with the ways of covering it. In the computed legs' order. */
  readonly legs: PlannedDay["legs"];
  /** What on the day is still being worked out after a change to it, or undefined for nothing. */
  readonly waiting: Waiting | undefined;
  /** The stop under the pointer, here or on the map beside it. */
  readonly hoveredStopId: string | null;
  readonly onHoverStop: (stopId: string | null) => void;
  /** A stop opened to see what the place is like. */
  readonly onOpenStop: (stopId: string) => void;
  /** One end of the day opened the same way. */
  readonly onOpenEndpoint: (endpoint: EndpointRef) => void;
  /**
   * The stop the place sheet is open on, which may be on another day, and the
   * end of a day it is open on instead, which may be another day's.
   */
  readonly openedStopId: string | null;
  readonly openedEndpoint: EndpointRef | null;
  /**
   * The card whose place a moving pill in the place sheet would give the
   * open stop, while a pointer is on that pill, counted from zero, or null.
   */
  readonly movingTo: number | null;
  /** The leg under the pointer, here or on the map beside it. */
  readonly hoveredLegIndex: number | null;
  readonly onHoverLeg: (legIndex: number | null) => void;
  /**
   * The end of the day under the pointer, here or on the map beside it, named
   * by the place it is at. A day that starts and ends at the same place has
   * one marker for both, and pointing at either row lights it.
   */
  readonly hoveredEndpointId: string | null;
  readonly onHoverEndpoint: (placeId: string | null) => void;
  /** Null for a reader who holds no edit token. */
  readonly actions: DayActions | null;
  /** Takes the reader to the search field, from a day with nothing on it or from the foot of its last stop. Null for a reader who cannot edit. */
  readonly onFindPlace: (() => void) | null;
  /** Tells the planner which stop is being carried, or that none is, for the strip of days. */
  readonly onCarry: (stopId: string | null) => void;
  /** The last stop let go on another day, which goes from this one as the stop being carried. */
  readonly sentAway: string | null;
  /** Whether the day is changing places with another, and waiting on its times for its new date. */
  readonly rearranging: boolean;
}

/**
 * The marker for an end of the day, as the map draws it: a sage square with
 * one corner cut, at the size the map draws a stop, carrying the glyph for
 * the end it is. One element for the row that has the place and the row that
 * offers to find one, so an end of the day is one shape wherever it is seen,
 * and the row offering it shows the shape it will get.
 */
function EndpointMark({
  which,
  className = "",
}: {
  readonly which: keyof typeof MARKS;
  /** Where a row puts it when not in the middle of the row, where it sits by default. */
  readonly className?: string;
}) {
  const Mark = MARKS[which];
  return (
    <span
      className={`grid h-[30px] w-[30px] shrink-0 place-items-center self-center rounded-[13px_13px_13px_4px] bg-sage-600 text-paper ${className}`}
    >
      <Mark size={15} strokeWidth={2.75} />
    </span>
  );
}

/** The filled and empty ends share a shell, marker column and text edge. */
const ENDPOINT_ROW =
  "grid w-full grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-x-[13px] rounded-row text-left";

/**
 * Where the day starts and where it ends. A different shape from a stop, not
 * merely a different colour: a rounded square in sage with one corner cut,
 * against the numbered terracotta discs of the stops between them.
 */
function Anchor({
  which,
  endpoint,
  fallback,
  time,
  waiting,
  setTime,
  hours,
  onChange,
  onRemove,
  hovered,
  opened,
  onHover,
  onOpen,
}: {
  readonly which: keyof typeof MARKS;
  readonly endpoint: DayEndpoint;
  /** Said when the place has no address of its own. */
  readonly fallback: string;
  /**
   * When the day passes this end. Where it ends is worked out from
   * everything before it, so it is only ever read.
   */
  readonly time: string | null;
  /** Whether that time is the last one known, and being worked out again. */
  readonly waiting: boolean;
  /**
   * What sets that time instead of reading it, for the start of the day for
   * someone who may change it: the start point's time is when the day
   * leaves, the one clock on it. Null wherever the time is only read.
   */
  readonly setTime: React.ReactNode;
  /** When the place is open on this day, or null when we do not know. */
  readonly hours: string | null;
  /** Null for a reader who cannot change this end, or while its picker is open. */
  readonly onChange: (() => void) | null;
  readonly onRemove: (() => void) | null;
  /** Whether the pointer is on this place, here or on the map beside it. */
  readonly hovered: boolean;
  /** Whether the place sheet beside the map is open on this end, from this row. */
  readonly opened: boolean;
  readonly onHover: (placeId: string | null) => void;
  /** Opens what the place is like: its pictures, its rating, what people say. */
  readonly onOpen: () => void;
}) {
  const row = useRef<HTMLDivElement | null>(null);
  /**
   * Whether the pointer is over one of the row's controls rather than the row
   * itself: the start's time, or a tool. The end's marker on the map stays lit
   * all the same, since every control on the row is about this end.
   */
  const { onControl, pointAt, leave } = useOnControl(row);

  /**
   * Brought into view when the map points at it, the way a card is, and only
   * then. A day that ends where it started has two rows for the one place, and
   * both are lit for a pointer on either: brought into view for that as well,
   * the other row took the list away to itself, and the row being pointed at,
   * with the time about to be set on it, out from under the pointer.
   */
  useEffect(() => {
    const onTheDay = row.current?.closest("[role='tabpanel']")?.matches(":hover") === true;
    if (hovered && !onTheDay) {
      row.current?.scrollIntoView({ block: "nearest" });
    }
  }, [hovered]);

  return (
    /*
     * On the stop card's grid, to the pixel: the same marker column, the same
     * gap beside it, the same gutter either side, so the name and address here
     * sit on the same left edge as every stop's and the time and the tools on
     * the same right edge, with the marker under the discs. A flat row rather
     * than a raised card, and a third shorter than one: the ends of a day are
     * where it passes through, and a card as deep and as raised as a stop's
     * gave them the weight of the places it is for. Sage 100 inside an edge
     * of sage 200, the colour the sheets give an end, rather than paper inside
     * a hairline: that was a leg's pill, and the end above the first leg read
     * as one more of them. The same row, dashed on paper, is what offers to
     * choose an end that is not there yet, so the two read as one slot filled
     * and empty. Under the pointer it goes to sage 200, as today's day does,
     * inside a ring in its own colour, which for an end of the day is sage,
     * as its ring on the map is, and not while the pointer is on one of its
     * controls, which answers the pointer on its own, as a card's do. The
     * marker sits in the middle of the shorter
     * row rather than at its top, where a disc sits on a card whose content
     * runs on below it; the words and the time sit at the top, as a card's do.
     *
     * Open in the place sheet beside the map, it keeps its sage 100 inside a
     * 2px edge of sage 600, as a stop card open there takes its accent's,
     * and as a phone's map marks an end picked out. The second pixel is a
     * ring inside the first, so nothing on the row moves, and it holds under
     * the pointer, as an open card's colours do.
     *
     * On a desk only: a phone draws the day as a timeline, in day-timeline.
     */
    <div
      ref={row}
      onMouseEnter={() => {
        onHover(endpoint.place.id);
      }}
      onMouseOver={(event) => {
        pointAt(event.target);
      }}
      onMouseLeave={() => {
        onHover(null);
        leave();
      }}
      className={`${ENDPOINT_ROW} border px-4 py-[9px] ${
        opened
          ? "border-sage-600 bg-sage-100 inset-ring inset-ring-sage-600"
          : hovered && !onControl
            ? "border-sage-600/55 bg-sage-200"
            : "border-sage-200 bg-sage-100"
      }`}
    >
      <EndpointMark which={which} />

      {/* Words, not a button, as a stop's name and address are: what can be
          done to the place is in the tools, and a name that changed the
          place when it was pressed was a change nobody asked for. */}
      <div className="min-w-0 self-start">
        <p className="break-words font-display text-place text-ink">{endpoint.place.name}</p>
        {/* Secondary text, as a stop's address is: ink-faint, which is for
            placeholders, read at 3.7:1 on the row's sage, under the 4.5 text
            this size needs. */}
        <p className="mt-[3px] break-words text-meta text-ink-muted">
          {endpoint.place.address ?? fallback}
        </p>
        {/* The same line a stop card carries, in the same words and the same
            clock: a hotel that locks its doors at eleven is as much use to
            know about as a museum that shuts at five. */}
        {hours === null ? null : (
          <p className="mt-[5px] flex items-center gap-[5px] text-micro text-ink-muted tabular-nums">
            <ClockIcon size={12} className="shrink-0" />
            {hours}
          </p>
        )}
      </div>

      {/* The time, and under it what can be done to this end of the day: the
          same column a stop card keeps at its top right, on the same right
          edge, so the times of the whole day stand in one column, and the
          same tools in the same row, each in sight rather than behind a
          menu. The glyph that opens the place comes first, since a reader
          gets it too, then for someone who may change the end the pencil
          that changes it and the cross that takes it off. The word each
          glyph stands for is its name and its tooltip, so it is read out and
          can be hovered for. Drawn at 55 percent until the row is under the
          pointer, or the tools themselves are, as a card's tools are. */}
      {/* The tools stand 5px under a time that can be set, clear of the 24px
          its pill takes, and 2px under one that is only read, as on a card. */}
      <div
        className={`flex flex-none flex-col items-end self-start ${
          (setTime ?? null) === null ? "gap-[2px]" : "gap-[5px]"
        }`}
      >
        {/* An end the day did not have, or had at another place, has no
            time to keep while the way there is worked out, as a stop new to
            the day has none, and the room it will take is kept for it. */}
        {setTime ?? (
          <p
            className={`font-display text-time whitespace-nowrap text-terracotta-700 tabular-nums ${
              waiting ? `min-h-4 ${LAST_KNOWN}` : ""
            }`}
          >
            {time ??
              (waiting ? <span className="sr-only">Working out the time</span> : "Time not known")}
          </p>
        )}
        <span
          className={`-mr-[5px] -mb-px flex items-center hover:opacity-100 focus-within:opacity-100 ${
            hovered && !onControl ? "opacity-100" : "opacity-55"
          }`}
        >
          <AboutPlaceButton name={endpoint.place.name} onOpen={onOpen} />
          {/* The row stands at once as a place is chosen in the search under
              it, which goes, so the second press of a double press on a row
              of that list is never taken for one on these. */}
          {onChange === null ? null : (
            <button
              type="button"
              onClick={(event) => {
                if (event.detail < 2) {
                  onChange();
                }
              }}
              title="Change"
              aria-label={ENDS[which].change}
              className={TOOL}
            >
              <PencilIcon size={TOOL_GLYPH.pencil} strokeWidth={TOOL_GLYPH.stroke} />
            </button>
          )}
          {onRemove === null ? null : (
            <button
              type="button"
              onClick={(event) => {
                if (event.detail < 2) {
                  onRemove();
                }
              }}
              title="Remove"
              aria-label={ENDS[which].remove}
              className={TOOL}
            >
              <CloseIcon size={TOOL_GLYPH.close} strokeWidth={TOOL_GLYPH.stroke} />
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

/**
 * An end of the day nobody has set yet: the anchor's row, drawn as a dashed
 * outline on paper where the row has no place to stand on yet, with the
 * marker the end will get, the name of the end and what goes there, and a
 * plus at the end of the row. On the anchor's grid, so the marker and the
 * words stand where the place's will once there is one. The empty row can
 * be a little shorter because it has no clock or tools. On paper, a step under
 * the raised cards the stops are on and level with a leg, since it is an
 * offer rather than a place. The dash takes the accent under the pointer and
 * the paper lifts.
 */
const ADD_ENDPOINT = `${ENDPOINT_ROW} group border-[1.5px] border-dashed border-rule-strong bg-paper px-[15.5px] py-[8.5px] hover:border-terracotta hover:bg-paper-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta`;

/**
 * The day's thread across the room between a row offering an end of the day
 * and the stop card next to it, in the column a leg keeps it in, so the line
 * the day hangs on runs on to where an end would stand, as it runs down a leg
 * to an end that is there. Three of its dots whole and two clear of either
 * edge, as a leg's are, which takes 26px rather than the 12 every other block
 * on the panel keeps from the next.
 */
function ThreadToEnd() {
  return (
    <div aria-hidden="true" className="ml-1 flex h-[26px] w-[30px] justify-center py-[2px]">
      <span className="thread" />
    </div>
  );
}

/**
 * One end of a day: the point itself once there is one, the search while it is
 * being chosen, and otherwise the button that starts that off.
 *
 * A reader who cannot edit sees the point and nothing else, the same way they
 * see a stop without the controls on it.
 */
function EndpointSlot({
  which,
  day,
  endpoint,
  time,
  waiting,
  setTime,
  actions,
  joined,
  hoveredEndpointId,
  onHoverEndpoint,
  opened,
  onOpen,
}: {
  readonly which: "start" | "end";
  readonly day: DayPlan;
  readonly endpoint: DayEndpoint | null;
  readonly time: string | null;
  /** Whether the time is the last one known, and being worked out again. */
  readonly waiting: boolean;
  /** Sets the time rather than reading it; null wherever it is only read. */
  readonly setTime: React.ReactNode;
  readonly actions: DayActions | null;
  /**
   * Whether a stop card stands next to it on the day's side, so the day's
   * thread runs on to the row offering this end. With none the day is empty,
   * and the empty day draws the line its stops will hang on itself.
   */
  readonly joined: boolean;
  readonly hoveredEndpointId: string | null;
  readonly onHoverEndpoint: (placeId: string | null) => void;
  /** The end of a day the place sheet is open on, which may be another day's or another end. */
  readonly opened: EndpointRef | null;
  readonly onOpen: (endpoint: EndpointRef) => void;
}) {
  const section = useRef<HTMLDivElement | null>(null);
  const { picking, setPicking, error, write, remove } = useEndEdit(which, actions, section);
  const words = ENDS[which];
  /**
   * The search for this end, put away by Cancel or Escape, hands the focus
   * back to the row it was opened from, the offer to add the end or the end
   * itself, once that row is back: it went with the field it was in, and was
   * left nowhere. Put away by the focus going on, it stays where it went.
   */
  const refocus = useRef(false);
  useEffect(() => {
    if (picking || !refocus.current) {
      return;
    }
    refocus.current = false;
    section.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
  }, [picking]);

  /** Whether the row offers an end nobody has set yet. */
  const offered = endpoint === null && !picking && actions !== null;
  /** Whether the day's thread runs on from that offer, down to the first stop. */
  const threadOn = offered && joined && which === "start";

  return (
    <div ref={section}>
      {endpoint === null ? null : (
        <Anchor
          which={which}
          endpoint={endpoint}
          fallback={words.label}
          time={time}
          waiting={waiting}
          setTime={setTime}
          hours={hoursOn(endpoint.place, day)}
          onChange={actions === null || picking ? null : () => setPicking(true)}
          onRemove={actions === null || picking ? null : remove}
          hovered={hoveredEndpointId === endpoint.place.id}
          /* This row and no other: a day that starts and ends at one place
             has two rows for it, and the sheet was opened from one of them,
             whose end it offers to take off. */
          opened={
            opened !== null &&
            opened.dayId === day.id &&
            opened.which === which &&
            opened.placeId === endpoint.place.id
          }
          onHover={onHoverEndpoint}
          onOpen={() => {
            onOpen({ dayId: day.id, which, placeId: endpoint.place.id });
          }}
        />
      )}

      {picking ? (
        <div className="py-2">
          <EndpointPicker
            label={words.label}
            /* The same words the button said, so the search opens asking for
               what the row offered. */
            placeholder={words.hint}
            near={nearestPoint(day)}
            onChoose={write}
            onCancel={() => {
              refocus.current = true;
              setPicking(false);
            }}
            onLeave={() => {
              setPicking(false);
            }}
          />
        </div>
      ) : null}

      {/* The one case with nothing to show: an end nobody has set yet. The
          row says which end it is, because on a day with neither set the two
          of them are otherwise the same word twice, and under it what kind of
          place goes there. The name and the line under it sit where the
          place's name and address will. */}
      {offered ? (
        /* No room of its own from what is next to it on the day's side; the
           panel's own padding is on the other side. With a stop card there,
           the day's thread runs across the room between them, as it would
           down a leg to an end that was there. With nothing on the day, the
           empty day's line runs up to the row, and the empty day keeps the
           room beside its words. */
        <div>
          {joined && which === "end" ? <ThreadToEnd /> : null}
          <button
            type="button"
            // Not for the second press of a double press on the cross that
            // took the end off, which put this row under the pointer.
            onClick={(event) => {
              if (event.detail < 2) {
                setPicking(true);
              }
            }}
            className={ADD_ENDPOINT}
          >
            <EndpointMark which={which} />
            {/* The body face, not the display one a place's name is set in:
                this is an offer, and the display face is for what is on the
                day. */}
            <span className="min-w-0">
              <span className="block text-small/[1.15] font-semibold text-ink">{words.add}</span>
              <span className="mt-[3px] block text-micro/[1.25] text-ink-muted">{words.hint}</span>
            </span>
            {/* The plus sits at the same right edge as the filled row's tools. */}
            <span className="-mr-1 grid h-[22px] w-[22px] place-items-center text-ink-faint group-hover:text-terracotta-700">
              <PlusIcon size={15} strokeWidth={TOOL_GLYPH.stroke} />
            </span>
          </button>
        </div>
      ) : null}

      {/* Straight under the row it is about, and over the thread: past the
          thread it stood against the first stop, and read as that stop's. */}
      <Unfolding value={error} inSight className="scroll-mb-4">
        {(words) => (
          <Notice role="alert" className={threadOn ? "mt-1" : "mt-1 mb-2"}>
            {words}
          </Notice>
        )}
      </Unfolding>
      {threadOn ? <ThreadToEnd /> : null}
    </div>
  );
}

/**
 * The day as a person reads it, top to bottom: where it starts if it starts
 * anywhere, every leg and every stop in order, and where it ends if it ends
 * anywhere. Every conflict sits against the stop or the leg it belongs to.
 *
 * The order a stop is dragged into is settled here rather than inside a card,
 * because a move is about two stops and neither of them owns the other.
 */
export function DayItinerary({
  day,
  computed,
  legs,
  waiting,
  hoveredStopId,
  onHoverStop,
  onOpenStop,
  onOpenEndpoint,
  openedStopId,
  openedEndpoint,
  movingTo,
  hoveredLegIndex,
  onHoverLeg,
  hoveredEndpointId,
  onHoverEndpoint,
  actions,
  onFindPlace,
  onCarry,
  sentAway,
  rearranging,
}: DayItineraryProps) {
  /**
   * The stop being dragged, by its id: the day can be drawn again under it, as
   * the times of the last one moved arrive, or as that one goes back.
   */
  const [dragged, setDragged] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  /** Why the last stop moved along the day went back, said on its own card. */
  const moves = useMoveRefusal(day.id, list);
  const dayDrop = useDayDrop();
  /** Whether a carried stop is over a day in the strip, where the cards are not what it lands on. */
  const overDay = dayDrop.overDay;

  // A stop let go on another day leaves this one at once, before the browser
  // says the drag is over, and the "dragend" it then sends goes to a card no
  // longer on the page, which React never hears. The planner stops carrying
  // the stop as it is let go, so that is the end of the drag here as well.
  // Without this the card that took the stop's place stayed faded as the one
  // being dragged, and another card outlined as where it would land, until
  // the page was loaded again. Adjusted during the render rather than in an
  // effect, so neither is painted first.
  if (!dayDrop.carrying && (dragged !== null || overIndex !== null)) {
    setDragged(null);
    setOverIndex(null);
  }

  /**
   * When the day leaves, set where that time is shown rather than above the
   * day: on the start point's time when the day has one, and otherwise on
   * the first stop's arrival, which with nothing before it is the moment the
   * day sets out. One of the two, never both, in the colour of the one it is
   * on. Keyed by the day, so a time half chosen on one day is not carried to
   * the next.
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
        look={day.start === null ? "deskStop" : "deskStart"}
      />
    );

  const notes = new Map(day.stops.map((stop) => [stop.id, stop.note]));
  const places = new Map(day.stops.map((stop) => [stop.id, stop.place]));

  /** With no start point the first stop has no leg arriving at it. */
  const legOffset = day.start === null ? -1 : 0;
  const legToEnd = day.end === null ? undefined : computed.legs[computed.legs.length - 1];
  const plannedToEnd = legToEnd === undefined ? undefined : legs[legToEnd.index];

  /**
   * Each stop as the day draws it, with the leg that comes to it: what a
   * stop's card and its leg say, kept for a stop taken off the day so it is
   * drawn as it last was while it folds away. In the order the day is in on
   * the screen, which is the one a stop was just let go in, whether or not the
   * server has it yet.
   */
  const stopRows = computed.stops.map((stop, index) => {
    const leg = computed.legs[index + legOffset];
    const place = places.get(stop.stopId);
    return {
      stop,
      index,
      waiting: waiting?.stops.has(stop.stopId) === true,
      leg,
      legWaiting: leg !== undefined && waiting?.legs.has(leg.index) === true,
      legRetimed: leg !== undefined && waiting?.retimed.has(leg.index) === true,
      planned: leg === undefined ? undefined : legs[leg.index],
      address: place?.address ?? null,
      note: notes.get(stop.stopId) ?? null,
      openingHours: place === undefined ? null : hoursOn(place, day),
      conflicts: conflictsAtStop(computed.conflicts, stop.stopId),
      last: index === computed.stops.length - 1,
    };
  });
  /**
   * A stop added unfolds into the day, its card and the leg that comes to
   * it, and a stop taken off folds away, rather than either appearing or
   * going in one frame and moving the rest of the day at once. Another day
   * opened is drawn as it is.
   */
  const folding = useFoldingList(stopRows, (row) => row.stop.stopId, day.id, computed);
  /** The offer of a first stop, folding away as one arrives and unfolding as the last goes. */
  const empty = useFoldingValue(day.stops.length === 0 ? formatDayDate(day.date) : null, day.id);

  const clearDrag = (): void => {
    setDragged(null);
    setOverIndex(null);
    onCarry(null);
  };

  const pickUp = (index: number): void => {
    const stop = computed.stops[index];
    if (rearranging || stop === undefined) {
      return;
    }
    setDragged(stop.stopId);
    onCarry(stop.stopId);
  };

  /**
   * The stop dragged takes the place it was let go on, the rest closing up,
   * and the day is ready for the next. If it is refused, the day is back as it
   * was before this hears of it, so the card it is said on is where it will
   * stay by the time it is brought into sight.
   */
  const drop = (toIndex: number): void => {
    const stopId = dragged;
    clearDrag();
    const from = computed.stops.findIndex((stop) => stop.stopId === stopId);
    if (actions === null || rearranging || stopId === null || from === -1 || from === toIndex) {
      return;
    }
    actions.moveStop({ stopId, toPosition: toIndex }, moves.asked(stopId));
  };

  return (
    <div>
      {/* Each by its day, so a search open on one, or why one went back, is
          never carried to the next. */}
      <EndpointSlot
        key={`start-${day.id}`}
        which="start"
        day={day}
        endpoint={day.start}
        time={formatClock(computed.begins.minutesFromMidnight)}
        waiting={false}
        setTime={leaveAt}
        actions={actions}
        joined={day.stops.length > 0}
        hoveredEndpointId={hoveredEndpointId}
        onHoverEndpoint={onHoverEndpoint}
        opened={openedEndpoint}
        onOpen={onOpenEndpoint}
      />

      {/* Right up against the start of the day and the end, whether each is
          a place or the row offering one, or the leg to the end when there
          is one, so the empty day's line runs from where the day starts to
          where it ends. The room every block keeps from the next is inside
          the empty day, beside its words. */}
      {empty.shown === null ? null : (
        <Fold fold={empty.fold} onDone={empty.done}>
          <EmptyDay dayName={empty.shown} onFindPlace={onFindPlace} />
        </Fold>
      )}

      {/* Faded whole only while the day changes places with another, when every
          time on it is the other date's. After any other change, what is still
          being worked out says so for itself, and the rest is as sure as it was
          and can go on being changed. */}
      <div
        ref={list}
        data-stop-list
        className={rearranging ? "opacity-55" : ""}
        aria-busy={rearranging || waiting !== undefined}
      >
        {folding.rows.map(({ key, item: row, fold }) => {
          /* A stop on its way off the day: drawn as it last was, as nothing
             in particular, the pointer and the sheet gone from it, and as
             the stop being carried if that is where it went. */
          const going = fold === "out";
          return (
            <Fold
              key={key}
              /* A stop added goes on the end of a day that is as often as not
                 longer than the panel, so it is brought into the panel as it
                 unfolds, 16px clear of its foot, or the place just asked for
                 would be put on the day where nobody could see it. */
              inSight
              className="scroll-mb-4"
              fold={fold}
              onDone={(way) => {
                folding.done(key, way);
              }}
            >
              {row.leg === undefined || row.planned === undefined ? null : row.legWaiting ? (
                <LegRowWaiting />
              ) : (
                <LegRow
                  leg={row.leg}
                  planned={row.planned}
                  retimed={row.legRetimed}
                  hovered={!going && hoveredLegIndex === row.leg.index}
                  onHover={onHoverLeg}
                  onChange={actions === null ? null : actions.changeLegMode}
                />
              )}
              <StopCard
                position={row.index + 1}
                hovered={!going && hoveredStopId === key}
                opened={!going && openedStopId === key}
                onHover={onHoverStop}
                onOpen={() => {
                  onOpenStop(key);
                }}
                index={row.index}
                stop={row.stop}
                waiting={row.waiting}
                address={row.address}
                note={row.note}
                openingHours={row.openingHours}
                conflicts={row.conflicts}
                actions={actions}
                leaveAt={!going && row.index === 0 && day.start === null ? leaveAt : null}
                /* The next place is offered on the last card, as the next
                   number under its disc, since that is where a place found
                   in the search is added. A last card going keeps it as it
                   folds. */
                onAddNext={row.last ? onFindPlace : null}
                refused={moves.refused?.stopId === key ? moves.refused.words : null}
                dragging={key === (going ? sentAway : dragged)}
                dragOver={!going && overIndex === row.index && overDay === null}
                aimed={!going && movingTo === row.index && dragged === null && !rearranging}
                onDragStart={pickUp}
                onDragOver={setOverIndex}
                onDrop={drop}
                onDragEnd={clearDrag}
              />
            </Fold>
          );
        })}

        {legToEnd === undefined || plannedToEnd === undefined ? null : waiting?.legs.has(
            legToEnd.index,
          ) === true ? (
          <LegRowWaiting />
        ) : (
          <LegRow
            key={day.id}
            leg={legToEnd}
            planned={plannedToEnd}
            retimed={waiting?.retimed.has(legToEnd.index) === true}
            hovered={hoveredLegIndex === legToEnd.index}
            onHover={onHoverLeg}
            onChange={actions === null ? null : actions.changeLegMode}
          />
        )}
      </div>

      {rearranging ? (
        <p className="mt-2 px-[10px] text-micro text-ink-muted">Working out the new times.</p>
      ) : null}

      <EndpointSlot
        key={`end-${day.id}`}
        which="end"
        day={day}
        endpoint={day.end}
        time={
          computed.ends === null ? null : formatClock(computed.ends.minutesFromMidnight)
        }
        waiting={waiting?.end === true}
        setTime={null}
        actions={actions}
        joined={day.stops.length > 0}
        hoveredEndpointId={hoveredEndpointId}
        onHoverEndpoint={onHoverEndpoint}
        opened={openedEndpoint}
        onOpen={onOpenEndpoint}
      />

    </div>
  );
}
