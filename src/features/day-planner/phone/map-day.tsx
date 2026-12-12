"use client";

import { Fragment, useEffect, useRef } from "react";
import type { ComputedLeg } from "@/core/time/compute-day";
import { routeStroke } from "@/features/trip-map/route-style";
import { ArrowRightIcon } from "@/ui/icons";
import { outsidePressIsTaken } from "@/ui/use-outside-press";
import { useSlidingPill } from "@/ui/use-sliding-pill";
import { MARKS } from "../day-ends";
import { canSlideDays, slideDay } from "../day-slide";
import { formatDayDate, formatDayTab } from "../format-day-date";
import { formatDayTime } from "../format-day-time";
import { LAST_KNOWN, legColor, MODE_ICON, MODE_WORDS } from "../leg-marks";
import type { ShownDay } from "../unsaved/shown-days";

/**
 * What is picked out on a phone's map: a stop, by its id; one end of the open
 * day; or a leg, by its place in the day's travel order, which is how the map
 * counts and colours its lines.
 */
export type Picked =
  | { readonly kind: "stop"; readonly stopId: string }
  | { readonly kind: "end"; readonly which: "start" | "end" }
  | { readonly kind: "leg"; readonly index: number };

/** How a card or a leg is found in the row by what it stands for. */
function pickKey(pick: Picked): string {
  switch (pick.kind) {
    case "stop":
      return pick.stopId;
    case "end":
      return pick.which;
    case "leg":
      return `leg-${String(pick.index)}`;
  }
}

interface MapDayProps {
  readonly days: readonly ShownDay[];
  readonly selectedIndex: number;
  readonly onSelect: (index: number) => void;
  /** The place or leg picked out on the map, by its card, its bead or its marker, or null. */
  readonly picked: Picked | null;
  /** Picks a place or a leg out, or with null lets go of whatever is picked. */
  readonly onPick: (picked: Picked | null) => void;
  /** Opens the stop that is already picked out, to see what the place is like. */
  readonly onOpen: (stopId: string) => void;
  /** Opens the end of the day that is already picked out, the same way. */
  readonly onOpenEnd: (which: "start" | "end") => void;
}

/** How far apart two cards stand, which is how long the leg between them is drawn. */
const LEG_LENGTH = 60;

/**
 * How the day gets from one place to the next, between their cards: the leg as
 * the map draws it, its pattern in its own ink over a casing of paper, from
 * one card's edge to the other's, and at its middle the glyph its row on Plan
 * carries, on a 28px bead of raised paper ringed in the same ink. So the row
 * is the key to the lines over it: a dotted line on the map is the walk drawn
 * with the same dots in the same colour down here. The line is as thin as a
 * desk's key draws its samples, since this is a sample and not a route.
 *
 * Pressed, it picks its leg out as a card picks its place out: the bead fills
 * with its ink inside a soft ring of it, the way a picked marker takes a ring,
 * and the leg's line on the map is drawn heavier inside its halo, as a leg
 * under the pointer is on a desk. Pressed again, it lets the leg go. The whole
 * of the room between the cards answers a finger, since the bead is smaller
 * than one. Read out as the way and the two places it joins.
 */
function StripLeg({
  leg,
  on,
  onPress,
}: {
  readonly leg: ComputedLeg;
  readonly on: boolean;
  readonly onPress: () => void;
}) {
  const Icon = MODE_ICON[leg.mode];
  const ink = legColor(leg.index);
  const stroke = routeStroke(leg.mode);
  const weight = stroke.roundCaps ? 3.6 : 3.2;
  const line = {
    d: `M0 4h${String(LEG_LENGTH)}`,
    strokeDasharray: stroke.dashArray ?? undefined,
    strokeLinecap: stroke.roundCaps ? ("round" as const) : ("butt" as const),
  };
  return (
    // Over the row's gap on either side, so the line runs card to card.
    <button
      type="button"
      data-pick={`leg-${String(leg.index)}`}
      aria-pressed={on}
      aria-label={`${MODE_WORDS[leg.mode]} from ${leg.fromName} to ${leg.toName}`}
      onClick={onPress}
      className="relative -mx-[10px] grid min-h-11 shrink-0 place-items-center self-center rounded-pill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
      style={{ width: LEG_LENGTH, color: ink }}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${String(LEG_LENGTH)} 8`}
        width={LEG_LENGTH}
        height="8"
        className="absolute top-1/2 left-0 -translate-y-1/2"
      >
        <path {...line} stroke="var(--color-paper)" strokeWidth={weight + 2.2} />
        <path {...line} stroke="currentColor" strokeWidth={weight} />
      </svg>
      <span
        className={`relative grid h-7 w-7 place-items-center rounded-pill border-2 border-current shadow-sm transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none ${
          on ? "bg-current" : "bg-paper-raised"
        }`}
        style={
          on
            ? { boxShadow: `0 0 0 5px color-mix(in srgb, ${ink} 22%, transparent), var(--shadow-sm)` }
            : undefined
        }
      >
        <Icon size={15} strokeWidth={2.75} className={on ? "text-paper" : undefined} />
      </span>
    </button>
  );
}

/**
 * The room a leg takes between two cards, while nobody has worked it out yet:
 * left empty, since there is no way to draw and the map has no line for it
 * either, and kept, so the cards stand where they will once there is.
 */
function StripLegWaiting() {
  return (
    <span aria-hidden="true" className="-mx-[10px] shrink-0" style={{ width: LEG_LENGTH }} />
  );
}

/**
 * A card in the row, a stop's or an end's: one size and one shape for both.
 * The surface is each one's own, raised paper for a stop and sage 100 for an
 * end, the colour an end stands on wherever the day is drawn.
 */
const CARD_FACE =
  "flex items-center gap-3 rounded-card border-2 px-[14px] py-[13px] text-left shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";
const CARD = `${CARD_FACE} w-[250px] shrink-0`;

/**
 * One end of the day in the row, laid out as a stop's card is: the end's own
 * mark where a stop has its number, the sage square with one corner cut and
 * its glyph, as large as a stop's disc; the place's name; and what the day
 * does there with the time it does it, "Leave at 09:00", "Finish at 17:40",
 * or "Back at 17:40" where the day ends where it started, the words the day's
 * own view says. Picked out, its edge takes sage, the colour of its marker's
 * ring on the map, as a stop's card takes the accent. With no time, because
 * a leg on the way could not be answered, it says the place alone.
 */
function EndCard({
  which,
  day,
  on,
  onPress,
}: {
  readonly which: "start" | "end";
  readonly day: ShownDay;
  readonly on: boolean;
  readonly onPress: () => void;
}) {
  const endpoint = day.plan[which];
  if (endpoint === null) {
    return null;
  }
  const Mark = MARKS[which];
  const time = which === "start" ? day.computed.begins : day.computed.ends;
  const back = which === "end" && day.plan.start?.place.id === endpoint.place.id;
  const verb = which === "start" ? "Leave at" : back ? "Back at" : "Finish at";
  return (
    <button
      type="button"
      data-pick={which}
      aria-pressed={on}
      onClick={onPress}
      className={`${CARD} bg-sage-100 ${on ? "border-sage-600" : "border-transparent"}`}
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[14px_14px_14px_4px] bg-sage-600 text-paper">
        <Mark size={15} strokeWidth={2.75} />
        <span className="sr-only">{which === "start" ? "Start of the day" : "End of the day"}</span>
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="truncate font-display text-place text-ink">{endpoint.place.name}</span>
        {time === null ? null : (
          <span
            className={`text-meta/none font-semibold whitespace-nowrap text-ink-muted tabular-nums ${
              which === "end" && day.waiting?.end === true ? LAST_KNOWN : ""
            }`}
          >
            {`${verb} ${formatDayTime(time)}`}
          </span>
        )}
      </span>
    </button>
  );
}

/** Laid over the map rather than on paper, so each thing stands on a floating control's shadow. */
const CHIP =
  "shrink-0 rounded-pill border px-[15px] py-[11px] text-small/none font-bold whitespace-nowrap shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/**
 * What a phone's map view carries over the map, as design 1b of "PlanToGo
 * iPhone app" draws it, along its foot: a chip for every day, "Day 1 · Sat
 * 10", the open one filled in the accent's deepest brown, so the map can go
 * from day to day without going back to the list; and under the days the day
 * in order, a card for where it starts, every stop and where it ends, the
 * ends when it has them: a stop's number on the disc the map marks it with,
 * an end's mark, the name, and the times. Each leg is drawn between the cards
 * of the two places it joins, its way on a bead at its middle, which is how a
 * phone's map is given the key a desk draws under its own. A day with no stop
 * says so between its ends, and draws no leg across the words. Each row
 * scrolls sideways over the map, and the places start again from their
 * beginning whenever another day is shown. The search stands over the map's
 * top, laid there by whoever holds it, and its list opens over these rows,
 * which stay where they are under it.
 * While it is open they still scroll under a finger, and a press on them
 * closes the search and does nothing else, as a press on the map does: it is
 * the search's, which has heard it and gone by the time the press lands, so
 * whether one was open is asked as the press begins.
 *
 * A card pressed picks its place out: the card takes an edge, the accent for a
 * stop and sage for an end, and its marker on the map is drawn large, as a
 * marker under the pointer is on a desk. Pressed again, it opens the place. A
 * marker pressed picks its card out the same way, and the row brings that card
 * into sight. A leg's bead pressed picks the leg out the same way, its line on
 * the map drawn heavier, and pressed again lets it go. A press on the map,
 * anywhere but a marker, lets go of whatever is picked out, which whoever
 * holds the map is told of.
 *
 * Over the map, under the bar of views at the foot of the window: the cards
 * stand twelve clear of the bar. Fixed to the window rather than to the map,
 * so whoever lays them out can lay them with the search, under its list. On a
 * phone only.
 */
export function MapDay({
  days,
  selectedIndex,
  onSelect,
  picked,
  onPick,
  onOpen,
  onOpenEnd,
}: MapDayProps) {
  const selected = days[selectedIndex] ?? days[0];
  const cards = useRef<HTMLDivElement | null>(null);
  /** Whether the press under way began with the search open, and so is the search's. */
  const spent = useRef(false);
  /** The row of days, whose chosen fill slides to the day chosen. */
  const chips = useSlidingPill<HTMLDivElement>(selectedIndex);
  /** The day slide running, so only the latest one tidies up after itself. */
  const sliding = useRef<ViewTransition | null>(null);

  /**
   * A day chosen on the map, slid to as one chosen in the strip is (see
   * day-slide.css): the row of its places goes out on one side as the day
   * chosen's comes in on the other, a later day from the right and an
   * earlier from the left, as the chosen day's fill slides along the row of
   * days above it. At once where the browser has no view transitions or the
   * reader has asked for less motion.
   */
  const choose = (index: number): void => {
    if (index === selectedIndex || !canSlideDays()) {
      onSelect(index);
      return;
    }
    slideDay(
      index > selectedIndex ? "day-on" : "day-back",
      () => {
        onSelect(index);
      },
      sliding,
    );
  };

  /**
   * The places are a row of their own for each day (see its key), which
   * Chrome and Safari draw from its beginning. Firefox gives a row the scroll
   * its place in the page had when it was last put out of the page, so a day
   * chosen on Plan came back to the map scrolled as the day before was left:
   * the row is taken to its beginning the first time it is laid out.
   */
  const shownDayId = selected?.plan.id;
  useEffect(() => {
    const row = cards.current;
    if (row === null) {
      return;
    }
    const watch = new ResizeObserver(() => {
      if (row.getClientRects().length > 0) {
        watch.disconnect();
        row.scrollTo({ left: 0, behavior: "instant" });
      }
    });
    watch.observe(row);
    return () => {
      watch.disconnect();
    };
  }, [shownDayId]);

  /** A place picked on the map has its card brought into sight, by the least the row can move. */
  useEffect(() => {
    if (picked === null) {
      return;
    }
    cards.current
      ?.querySelector<HTMLElement>(`[data-pick="${pickKey(picked)}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [picked]);

  if (selected === undefined) {
    return null;
  }
  /** With no start point the first stop has no leg arriving at it. */
  const legOffset = selected.plan.start === null ? -1 : 0;
  const stops = selected.computed.stops;
  /** The leg out to the end, drawn only from a stop's card: with no stop it would run across the words. */
  const legToEnd =
    stops.length === 0 || selected.plan.end === null
      ? undefined
      : selected.computed.legs[selected.computed.legs.length - 1];
  const endPicked = (which: "start" | "end"): boolean =>
    picked?.kind === "end" && picked.which === which;
  const pressEnd = (which: "start" | "end"): void => {
    if (endPicked(which)) {
      onOpenEnd(which);
    } else {
      onPick({ kind: "end", which });
    }
  };
  const legWaiting = (leg: ComputedLeg): boolean =>
    selected.waiting?.legs.has(leg.index) === true;
  const legPicked = (leg: ComputedLeg): boolean =>
    picked?.kind === "leg" && picked.index === leg.index;
  /** A leg has nothing to open from here, so pressed again it is let go. */
  const pressLeg = (leg: ComputedLeg): void => {
    onPick(legPicked(leg) ? null : { kind: "leg", index: leg.index });
  };
  return (
    /* One column on the bar of views: the days, and under them the day's
       places, 8px apart. Each row keeps room inside it for its shadows,
       which a row that scrolls would otherwise cut off, and the 12px the
       places keep under them is what stands them twelve clear of the bar.
       Stood that much over the bar's 54px as well, they were twice that. */
    <div
      onPointerDownCapture={() => {
        spent.current = outsidePressIsTaken();
      }}
      // A finger that went on to scroll a row ends no press, and leaves none
      // to be spent on whatever is pressed next.
      onPointerCancelCapture={() => {
        spent.current = false;
      }}
      onClickCapture={(event) => {
        if (spent.current) {
          spent.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      className="fixed inset-x-0 bottom-[calc(max(20px,env(safe-area-inset-bottom))+54px)] z-[2] flex flex-col lg:hidden"
    >
      {/* The chosen day's fill is one pill for the row, slid to the day
          chosen as the strip's card is, over the chips rather than under
          them, since each chip is solid on the map, and the days' words drawn
          again in paper and cut to it (see use-sliding-pill). The chosen chip
          paints its own fill only until the pill is laid over it. */}
      <div
        ref={chips}
        role="group"
        aria-label="Days of this trip"
        className="group/chips relative flex gap-[6px] overflow-x-auto px-4 pt-2 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <span
          aria-hidden="true"
          className="sliding-pill pointer-events-none z-[1] rounded-pill bg-terracotta-800 shadow-sm"
        />
        {days.map((day, index) => {
          const on = index === selectedIndex;
          return (
            <button
              key={day.plan.id}
              type="button"
              aria-pressed={on}
              aria-label={`Day ${String(index + 1)}, ${formatDayDate(day.plan.date)}`}
              onClick={() => {
                choose(index);
              }}
              className={`${CHIP} relative ${
                on
                  ? "border-terracotta-800 bg-terracotta-800 text-paper group-data-[placed]/chips:border-rule group-data-[placed]/chips:bg-paper-raised group-data-[placed]/chips:text-ink"
                  : "border-rule bg-paper-raised text-ink hover:bg-paper-sunken"
              }`}
            >
              {`Day ${String(index + 1)} · ${formatDayTab(day.plan.date)}`}
            </button>
          );
        })}
        <span
          aria-hidden="true"
          className="sliding-ink pointer-events-none absolute inset-0 z-[1] gap-[6px] px-4 pt-2 pb-1 text-paper"
        >
          {days.map((day, index) => (
            <span key={day.plan.id} className={`${CHIP} border-transparent shadow-none`}>
              {`Day ${String(index + 1)} · ${formatDayTab(day.plan.date)}`}
            </span>
          ))}
        </span>
      </div>

      {/* What slides when the day changes (see day-slide.css). A row of its
          own for each day, so another day's places start from their
          beginning, its start or its first stop, wherever the row was left
          on the day before, however the day was chosen: on Plan as well,
          while these rows are out of the page and a row kept for every day
          would come back scrolled as it was left. */}
      <div
        key={selected.plan.id}
        ref={cards}
        role="group"
        aria-label={`Places on Day ${String(selectedIndex + 1)}`}
        className="map-day-cards flex gap-[10px] overflow-x-auto px-4 pt-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <EndCard
          which="start"
          day={selected}
          on={endPicked("start")}
          onPress={() => {
            pressEnd("start");
          }}
        />

        {stops.map((stop, index) => {
          const on = picked?.kind === "stop" && picked.stopId === stop.stopId;
          // The leg arriving at this stop, from the stop before it or from
          // the start of the day, between the two cards.
          const leg = selected.computed.legs[index + legOffset];
          const waiting = selected.waiting?.stops.has(stop.stopId) === true;
          return (
            <Fragment key={stop.stopId}>
              {leg === undefined ? null : legWaiting(leg) ? (
                <StripLegWaiting />
              ) : (
                <StripLeg
                  leg={leg}
                  on={legPicked(leg)}
                  onPress={() => {
                    pressLeg(leg);
                  }}
                />
              )}
              <button
                type="button"
                data-pick={stop.stopId}
                aria-pressed={on}
                onClick={() => {
                  if (on) {
                    onOpen(stop.stopId);
                  } else {
                    onPick({ kind: "stop", stopId: stop.stopId });
                  }
                }}
                className={`${CARD} bg-paper-raised ${on ? "border-terracotta" : "border-transparent"}`}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-pill bg-terracotta font-display text-body/none font-semibold text-paper tabular-nums">
                  <span aria-hidden="true">{index + 1}</span>
                  <span className="sr-only">Stop {index + 1}</span>
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="truncate font-display text-place text-ink">{stop.placeName}</span>
                  {stop.arrival === null ? (
                    // The line its times will stand on, so the name is where
                    // it will be once they do.
                    waiting ? (
                      <span className="text-meta/none">
                        <span aria-hidden="true">&nbsp;</span>
                        <span className="sr-only">Working out the time</span>
                      </span>
                    ) : null
                  ) : (
                    <span
                      className={`flex items-center gap-[5px] text-meta/none font-semibold whitespace-nowrap text-ink-muted tabular-nums ${
                        waiting ? LAST_KNOWN : ""
                      }`}
                    >
                      {formatDayTime(stop.arrival)}
                      {stop.departure === null ? null : (
                        <>
                          <ArrowRightIcon size={12} strokeWidth={2.5} className="shrink-0" />
                          <span className="sr-only">to</span>
                          {formatDayTime(stop.departure)}
                        </>
                      )}
                    </span>
                  )}
                </span>
              </button>
            </Fragment>
          );
        })}

        {/* Between the ends when there are any, on a card with a card's
            edge and room: across the whole row when nothing stands beside
            it, and between a day's ends a card's width at least, so its
            words stand on one line, where squeezed they wrapped and stood
            the ends taller with them. At least as tall as a card's two
            lines, so the row is one height on every day and the days over
            it do not move as the day changes. */}
        {stops.length === 0 ? (
          <p className={`${CARD_FACE} min-w-[250px] flex-1 border-transparent bg-paper-raised`}>
            <span className="flex min-h-[calc(var(--text-place)*var(--text-place--line-height)+var(--spacing)+var(--text-meta))] items-center text-body font-semibold text-ink">
              No stops on this day yet
            </span>
          </p>
        ) : null}

        {legToEnd === undefined ? null : legWaiting(legToEnd) ? (
          <StripLegWaiting />
        ) : (
          <StripLeg
            leg={legToEnd}
            on={legPicked(legToEnd)}
            onPress={() => {
              pressLeg(legToEnd);
            }}
          />
        )}
        <EndCard
          which="end"
          day={selected}
          on={endPicked("end")}
          onPress={() => {
            pressEnd("end");
          }}
        />
      </div>
    </div>
  );
}
