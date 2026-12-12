"use client";

import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { useScrollBar } from "@/ui/use-scroll-bar";
import type { PlannedDay } from "./compute-trip";
import { DayDropContext } from "./day-drop";
import { DayFoot } from "./day-foot";
import type { EndpointRef } from "./day-itinerary";
import { DayItinerary } from "./day-itinerary";
import { DayTabs } from "./day-tabs";
import type { ShownDay } from "./unsaved/shown-days";
import { useRefusal } from "./unsaved/use-refusal";
import { GUTTER, HEADING_BAND, HEADING_BODY, HEADING_DATES } from "@/ui/panel-heading";
import type { Answer, DayActions } from "./day-actions";
import { formatDateRange, formatTripDates } from "@/core/time/date-range";
import { DayTimeline } from "./phone/day-timeline";

interface DayPlannerProps {
  readonly title: string;
  readonly days: readonly ShownDay[];
  /** The stop under the pointer, here or on the map beside it. */
  readonly hoveredStopId: string | null;
  readonly onHoverStop: (stopId: string | null) => void;
  /** A stop opened to see what the place is like. */
  readonly onOpenStop: (stopId: string) => void;
  /** One end of a day opened the same way. */
  readonly onOpenEndpoint: (endpoint: EndpointRef) => void;
  /** The stop the place sheet is open on, or null. */
  readonly openedStopId: string | null;
  /** The end of a day the place sheet is open on, or null. */
  readonly openedEndpoint: EndpointRef | null;
  /**
   * The card on the open day whose place a moving pill in the place sheet
   * would give the open stop, while a pointer is on that pill, or null.
   */
  readonly movingTo: number | null;
  /** The leg under the pointer, here or on the map beside it. */
  readonly hoveredLegIndex: number | null;
  readonly onHoverLeg: (legIndex: number | null) => void;
  /** The end of the day under the pointer, here or on the map, by its place. */
  readonly hoveredEndpointId: string | null;
  readonly onHoverEndpoint: (placeId: string | null) => void;
  readonly selectedIndex: number;
  readonly onSelect: (index: number) => void;
  /**
   * Whether the open day is changing places with another day while that is
   * written. It is shown on its new date at once, but its times are still the
   * ones worked out for the old one, so it is faded under a line saying so
   * until the new ones arrive.
   */
  readonly rearranging: boolean;
  /**
   * The trip's name and the two ends of it, editable. Null for a reader who
   * holds no edit token, who gets the heading and the range as plain text.
   */
  readonly settings: ReactNode;
  /**
   * What sits at the end of a reader's name row, in the place an editor's menu
   * takes: the one thing a reader can do to the trip, which is take it away
   * on paper. Ignored when there are settings, which carry their own row.
   */
  readonly exporting: ReactNode;
  /**
   * Puts one more empty day on the end of the trip, as it is pressed. Kept
   * apart from the day's own actions, which are about what is on a day rather
   * than how many there are. Null for a reader who holds no edit link.
   */
  readonly onAddDay: ((answer: Answer) => void) | null;
  /** Takes the reader to the search field, from a day with nothing on it. Null for a reader who cannot edit. */
  readonly onFindPlace: (() => void) | null;
  /**
   * Takes the reader to the same field to find one end of the open day, from
   * the card offering it on a phone. A desk finds an end in a search of its
   * own, under the row offering it. Null for a reader who cannot edit.
   */
  readonly onFindEnd: ((which: "start" | "end") => void) | null;
  /** Told as a stop on the open day is picked up and as it is let go. */
  readonly onCarrying: (inTheAir: boolean) => void;
  /**
   * Everything the day can be changed by. Null for a reader who holds no edit
   * token, whose day is read rather than edited.
   */
  readonly actions: DayActions | null;
  /**
   * Whether a note stands in the corner over the foot of the day for as long
   * as it lasts, which the connection being down does, rather than for a
   * moment as Saved does. The day then keeps room at its foot for it, so that
   * scrolled to its end its last line is not under it.
   */
  readonly noteStays: boolean;
}

/**
 * Both ends of the trip on the name's row, as short as an editor's dates
 * read there: the row is one line, and two dates written out in full with
 * their weekdays took most of it.
 */
function dateRange(days: readonly PlannedDay[]): string | null {
  const first = days[0];
  const last = days[days.length - 1];
  if (first === undefined || last === undefined) {
    return null;
  }
  return formatDateRange(first.plan.date, last.plan.date);
}

/** The same two ends with how many days they come to, for the line under the name on a phone. */
function tripDates(days: readonly PlannedDay[]): string | null {
  const first = days[0];
  const last = days[days.length - 1];
  if (first === undefined || last === undefined) {
    return null;
  }
  return formatTripDates(first.plan.date, last.plan.date);
}

/**
 * The right hand panel: what the trip is called, which day is open, and the day
 * itself underneath.
 *
 * The trip name and the day tabs are fixed on a desktop and only the day
 * scrolls, so what you are reading is always named above it. On a phone the
 * page is the scrolling surface and all of it goes up with the page, as
 * design 1b of "PlanToGo iPhone" has it: the trip's name, the strip of days,
 * and the day down one column of cards.
 */
export function DayPlanner({
  title,
  days,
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
  selectedIndex,
  onSelect,
  rearranging,
  settings,
  exporting,
  onAddDay,
  onFindPlace,
  onFindEnd,
  onCarrying,
  actions,
  noteStays,
}: DayPlannerProps) {
  const selected = days[selectedIndex] ?? days[0];
  const range = dateRange(days);
  const watchList = useScrollBar("y");

  /** The stop being carried on the open day, by its id, while one is. */
  const [carried, setCarried] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<number | null>(null);
  /**
   * The last stop let go on another day. It is off this one at once, and last
   * on that one, and folds away here as the stop that was being carried rather
   * than as one taken off. It comes back if the move is refused.
   */
  const [sentAway, setSentAway] = useState<string | null>(null);
  const heading = useRef<HTMLDivElement | null>(null);
  /** Why the last stop let go on a day in the strip came back, said under the strip. */
  const refusal = useRefusal(heading);

  const carry = (stopId: string | null): void => {
    setCarried(stopId);
    onCarrying(stopId !== null);
    if (stopId === null) {
      setOverDay(null);
    }
  };

  // A place refused while its card is in the air goes from under the pointer,
  // and the browser tells a card no longer on the page that the drag is over.
  // So it is over here too, or the strip would go on offering its days.
  if (carried !== null && selected?.plan.stops.every((stop) => stop.id !== carried) === true) {
    setCarried(null);
    setOverDay(null);
  }

  /** Puts the carried stop last on the day it was let go on, or nowhere for its own day. */
  const dropOnDay = (index: number): void => {
    const stopId = carried;
    const onto = days[index];
    carry(null);
    if (actions === null || stopId === null || onto === undefined || onto === selected) {
      return;
    }
    setSentAway(stopId);
    actions.moveStopToDay(
      { stopId, dayId: onto.plan.id, toPosition: onto.plan.stops.length },
      refusal.asked(),
    );
  };

  return (
    <DayDropContext
      value={{ carrying: carried !== null, overDay, setOverDay, dropOnDay, refused: refusal.words }}
    >
      {/* One block: the trip's name and the days. An editor gets both from
          the settings form, because the trip's name and dates are set there.
          A reader who cannot edit gets the heading and the strip on their
          own.

          Two things laid on the panel's sunken ground, the trip's pill and
          the day's card, in from the edge by the gutter and standing above
          the day, which scrolls under them, and over which its calendar and
          its menu open.

          On a phone the block is the head of the page, on the page's own
          paper, and goes up with it as it scrolls: nothing is stuck to the
          top of the window there, and what floats is the bar of views at
          its foot. */}
      <div
        ref={heading}
        className={`relative shrink-0 pt-[14px] ${GUTTER} lg:z-20 lg:bg-paper-sunken max-lg:pt-4`}
      >
        {settings ?? (
          <>
            <div className={HEADING_BAND}>
              {/* The page's headline on a phone, wrapping rather than cut
                  short, since nothing shares its line there. */}
              <h1 className="min-w-0 flex-1 truncate font-display text-title/[1.3] tracking-[-0.01em] text-ink max-lg:overflow-visible max-lg:text-headline max-lg:whitespace-normal">
                {title}
              </h1>
              {/* On the name's row rather than under it, the way an editor's
                  dates are: a fact about the trip beside its name. Under the
                  name on a phone, with how many days they come to. */}
              {range === null ? null : (
                <p className="shrink-0 text-small/none font-semibold whitespace-nowrap text-ink-muted tabular-nums max-lg:hidden">
                  {range}
                </p>
              )}
              <p className={HEADING_DATES}>{tripDates(days)}</p>
              {exporting}
            </div>
            <div className={HEADING_BODY}>
              {/* A reader's strip. An editor's comes with the settings, and
                  days are moved there. */}
              <DayTabs
                days={days.map((day) => day.plan)}
                selectedIndex={selectedIndex}
                onSelect={onSelect}
                onAddDay={onAddDay}
                adding={false}
                onSwapDays={null}
                movingTo={null}
              />
            </div>
          </>
        )}
      </div>

      {selected === undefined ? null : (
        <section
          id={`day-panel-${selected.plan.id}`}
          role="tabpanel"
          aria-labelledby={`day-tab-${selected.plan.id}`}
          tabIndex={0}
          /*
           * Its bar is always drawn, and three times the width of the others:
           * a day longer than the window is the one thing on the page a reader
           * has to find out about by scrolling, and a line that only appeared
           * under the pointer left a first-time reader with no sign that there
           * were stops below the last one they could see.
           *
           * Scroll anchoring off. A browser keeps whatever it picked as the
           * anchor still when something above it grows, so opening the ways of
           * getting somewhere pushed the panel out of the top of the list to
           * hold the stop underneath it in place. Off, the list stays exactly
           * where it was and the panel opens downwards, where it was clicked.
           *
           * Scrolled to its end, the day's last line stands 16px over the foot
           * of the list on a desk. On a phone the page keeps room at its foot
           * for the bar of views floating over it, so its last line stands the
           * same 16px clear of the bar: the bar stands as far off the window's
           * foot as the phone's own edge asks, 20px at least, and is 54px tall.
           *
           * While a note stays in the corner, the room is that much more: the
           * pill is 19px tall, 16px off the foot of the list on a desk and 12px
           * over the bar on a phone, and the last line stands 12px over it, as
           * the pill does over the bar.
           */
          ref={watchList}
          className={`day-panel scroll-line [--bar-width:6px] min-h-0 flex-1 overflow-x-hidden overflow-y-auto pt-3 [overflow-anchor:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta ${GUTTER} max-lg:overflow-visible ${
            noteStays
              ? "pb-[47px] max-lg:pb-[calc(max(20px,env(safe-area-inset-bottom))+97px)]"
              : "pb-4 max-lg:pb-[calc(max(20px,env(safe-area-inset-bottom))+70px)]"
          }`}
        >
          {/* The same day, laid out for the room each has: on a desk the
              cards on the panel beside the map, and on a phone one column of
              cards on a dotted thread, twelve under the strip of days, without the line the
              design writes between them saying what the day comes to. The
              foot of the phone's page keeps clear of the bar of views
              floating over it. */}
          <div className="max-lg:hidden">
            <DayItinerary
              day={selected.plan}
              computed={selected.computed}
              legs={selected.legs}
              waiting={selected.waiting}
              hoveredStopId={hoveredStopId}
              onHoverStop={onHoverStop}
              onOpenStop={onOpenStop}
              onOpenEndpoint={onOpenEndpoint}
              openedStopId={openedStopId}
              openedEndpoint={openedEndpoint}
              movingTo={movingTo}
              hoveredLegIndex={hoveredLegIndex}
              onHoverLeg={onHoverLeg}
              hoveredEndpointId={hoveredEndpointId}
              onHoverEndpoint={onHoverEndpoint}
              actions={actions}
              onFindPlace={onFindPlace}
              onCarry={carry}
              sentAway={sentAway}
              rearranging={rearranging}
            />
          </div>
          <div className="lg:hidden">
            <DayTimeline
              day={selected.plan}
              computed={selected.computed}
              legs={selected.legs}
              waiting={selected.waiting}
              onOpenStop={onOpenStop}
              onOpenEndpoint={onOpenEndpoint}
              actions={actions}
              onFindPlace={onFindPlace}
              onFindEnd={onFindEnd}
              onCarry={actions !== null && days.length > 1 ? carry : null}
              sentAway={sentAway}
              rearranging={rearranging}
            />
          </div>

          {/* Under the day, on both layouts, for someone who may change it:
              starting the day over and taking it off the trip. Keyed by the
              day, so a question asked of one day is never answered on the
              next. */}
          {actions === null ? null : (
            <DayFoot
              key={selected.plan.id}
              days={days.map((day) => day.plan)}
              index={days.indexOf(selected)}
              actions={actions}
            />
          )}
        </section>
      )}
    </DayDropContext>
  );
}
