"use client";

import type { DragEvent, PointerEvent, ReactNode, RefObject } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Conflict } from "@/core/model/conflict";
import type { ComputedStop } from "@/core/time/compute-day";
import { formatDuration } from "@/core/time/minutes";
import { ArrowRightIcon, ClockIcon, CloseIcon, GripIcon, InfoIcon } from "@/ui/icons";
import type { DayActions } from "./day-actions";
import { useDayDrop } from "./day-drop";
import { ConflictNotices } from "./conflict-notice";
import { formatDayTime } from "./format-day-time";
import { LAST_KNOWN } from "./leg-marks";
import { StayPicker } from "./stay-picker";
import { StopNote } from "./stop-note";
import type { CardSpan } from "./touch-carry";
import {
  CARRY_SLOP,
  cardUnder,
  dayUnder,
  daySpans,
  edgeScroll,
  scrolledBy,
  scrollerOf,
  scrollOn,
  spansBeside,
  visibleBand,
} from "./touch-carry";
import { useRefusal } from "./unsaved/use-refusal";
import { Notice } from "@/ui/notice";
import { Fold, Unfolding } from "@/ui/fold";
import { useFoldingValue } from "@/ui/use-folding";

/**
 * What on a card answers the pointer on its own: anything pressed or typed in,
 * and the picker a pill opens, gaps and headings and all.
 */
const CONTROLS = "button, a, input, textarea, select, [role='dialog']";

/**
 * Whether the pointer is over one of a card's own controls rather than the
 * card itself, for a stop's card and for an end of the day's row alike. Their
 * own hover is for the card: over a control, only the control answers, and
 * the card stays as it was. Told where the pointer has come onto by the
 * card's mouse over, which every element under the pointer passes up, and
 * told when it has left the card.
 */
export function useOnControl(card: RefObject<HTMLElement | null>): {
  readonly onControl: boolean;
  readonly pointAt: (target: EventTarget | null) => void;
  readonly leave: () => void;
} {
  const [onControl, setOnControl] = useState(false);
  return {
    onControl,
    pointAt: (target) => {
      const control = target instanceof Element ? target.closest(CONTROLS) : null;
      setOnControl(control !== null && card.current?.contains(control) === true);
    },
    leave: () => {
      setOnControl(false);
    },
  };
}

/**
 * Whether the pointer is over the day's own list. A row of the day, a stop's
 * card, a leg or an end, is lit both by the pointer on it and by the pointer
 * on its marker or its line on the map, and is brought into view only for
 * the map, or a pill in the place sheet aimed at it. Brought in for the
 * pointer on it, a row cut off at the list's edge slid in under the pointer
 * and took its buttons out from under it before a press could land.
 */
export function pointerOnTheDay(row: Element | null): boolean {
  return row?.closest("[role='tabpanel']")?.matches(":hover") === true;
}

/**
 * A card being carried by a finger on its grip. Kept in a ref rather than in
 * state, since it changes with every movement of the finger and nothing is
 * drawn from it but how far the card has been carried, which is state.
 */
interface Carry {
  readonly pointer: number;
  /** Where the finger went down, in the window, and how far the day was scrolled then. */
  readonly fromY: number;
  readonly fromScrolled: number;
  readonly scroller: HTMLElement | null;
  /** Where every card is, measured as this one is picked up, and again if the day is drawn again. */
  cards: readonly CardSpan[];
  /** Whether the finger has gone far enough for this to be a carry rather than a press. */
  carried: boolean;
  /** Where the finger is now, in the window. */
  x: number;
  y: number;
  /** The card it is over, which is where the stop goes when it is let go. */
  over: number;
  /** The day in the strip it is over instead, which takes the stop to that day. */
  overDay: number | null;
  /** The frame that runs the day on under a finger held near an edge. */
  frame: number;
}

/**
 * A small round button holding one glyph, for what acts on a whole row. The
 * ends of a day draw theirs the same way, so a control means the same thing
 * wherever on the thread it hangs.
 *
 * Twenty four on a desk, the least a pointer's target may be (WCAG 2.2,
 * 2.5.8): at twenty two, side by side with nothing between them, each was
 * short of it. The rows they stand in give back the two pixels, a pixel of
 * gap above and of margin below and at the right, so every glyph is where
 * it was and nothing round them moves.
 *
 * Forty on a phone, the glyph the same size in the middle of it, where the
 * ends of a day on the timeline carry theirs: pressed with a finger, two of
 * them at twenty two side by side were a third of a fingertip each.
 */
export const TOOL =
  "grid h-6 w-6 place-items-center rounded-pill text-ink-muted hover:bg-neutral-200 hover:text-ink disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta max-lg:h-10 max-lg:w-10";

/**
 * The glyph that opens what a place is like: its pictures, its rating, what
 * people say. First in the row of tools, before the ones that change the day,
 * because it is the one a reader gets too. Shared with the ends of a day for
 * the same reason TOOL is: the question is the same wherever it is asked.
 */
export function AboutPlaceButton({
  name,
  onOpen,
}: {
  readonly name: string;
  readonly onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      title="Place details"
      aria-label={`About ${name}`}
      className={TOOL}
    >
      <InfoIcon size={TOOL_GLYPH.info} strokeWidth={TOOL_GLYPH.stroke} />
    </button>
  );
}

/**
 * The glyphs on a tools row, each at the edge that brings the ink it puts on
 * the page to the size of the others.
 *
 * They are drawn in a box of 24 and fill it differently, so the edge is not
 * the size: the X runs 6 to 18, the pencil corner to corner. Measured rather
 * than guessed, painted stroke and all, these land within a tenth of a pixel
 * of each other at about ten and a half. The grip is two columns of dots and
 * cannot be as wide as the rest without being taller than them, so it matches
 * on height and is left narrow. The info circle is set a step over the rest,
 * because a round shape holds less ink than an X of the same extent and reads
 * smaller beside it at a matching size.
 */
export const TOOL_GLYPH = {
  stroke: 2.75,
  info: 14,
  pencil: 11,
  grip: 16,
  close: 17,
} as const;

/** A quarter of an hour: the smallest amount of time worth naming on a day. */
interface StopCardProps {
  /** Its number in the day, counted from one. */
  readonly position: number;
  /** Whether the pointer is on this place, here or on the map beside it. */
  readonly hovered: boolean;
  /** Whether the place sheet beside the map is open on this stop. */
  readonly opened: boolean;
  readonly onHover: (stopId: string | null) => void;
  /** Opens what the place is like: its pictures, its rating, what people say. */
  readonly onOpen: () => void;
  /** Where the stop sits in its day, counted from zero, which is what a move needs. */
  readonly index: number;
  readonly stop: ComputedStop;
  /**
   * Whether its times are still being worked out after a change to the day, so
   * the ones on it are the last known, or it has none yet because it has only
   * just come onto the day.
   */
  readonly waiting: boolean;
  readonly address: string | null;
  readonly note: string | null;
  /** When the place is open on this day, or null when we do not know. */
  readonly openingHours: string | null;
  readonly conflicts: readonly Conflict[];
  /** Null for a reader who holds no edit token, who gets the card and no controls. */
  readonly actions: DayActions | null;
  /**
   * What sets the day's leaving time, in place of this stop's arrival. Only
   * the first card of a day with no start point has it, since that arrival
   * is when the day leaves; null on every other card and for a reader.
   */
  readonly leaveAt: ReactNode;
  /**
   * Takes the traveller to the search field for the next place. Only the last
   * card on the day has it, because a place found there is added at the end
   * of the day, after this one; null on every other card and for a reader.
   */
  readonly onAddNext: (() => void) | null;
  /** Why the stop, moved along its day, went back to where it was, or null. */
  readonly refused: string | null;
  readonly dragging: boolean;
  readonly dragOver: boolean;
  /**
   * Whether a moving pill in the place sheet would give this card's place to
   * the open stop, while a pointer is on that pill. Drawn as a card a dragged
   * one is over, since pressing the pill does what letting it go here would.
   */
  readonly aimed: boolean;
  readonly onDragStart: (index: number) => void;
  readonly onDragOver: (index: number) => void;
  readonly onDrop: (index: number) => void;
  readonly onDragEnd: () => void;
}

/**
 * How much of the card shows in the picture a pointer carries: enough to tell
 * which card it is, little enough that the strip of days and the cards it is
 * carried over show through it.
 */
const CARRIED_OPACITY = "0.5";

/**
 * The picture of the card that the browser carries under a pointer, made
 * see-through.
 *
 * The browser's own picture is the card as it stands, solid, and carried up
 * to the strip of days it hid the day the stop was being taken to. This one is
 * a copy of the card at half strength, put where the browser can draw it from,
 * off the edge of the window, and taken away once it has been drawn. The copy
 * is what is faded rather than the box holding it, since the browser draws the
 * picture from the box and may leave the box's own opacity out. It is held by
 * the point the pointer took the card by, so the picture does not jump. The
 * copy loses its ids, which the card on the page still has, and its place in
 * the day, which is how a finger's carry finds the cards.
 */
function carrySeeThrough(event: DragEvent<HTMLElement>): void {
  const card = event.currentTarget;
  const copy = card.cloneNode(true);
  if (!(copy instanceof HTMLElement)) {
    return;
  }
  const box = card.getBoundingClientRect();
  for (const named of [copy, ...copy.querySelectorAll("[id]")]) {
    named.removeAttribute("id");
  }
  copy.removeAttribute("data-stop-index");
  copy.style.width = `${String(box.width)}px`;
  copy.style.opacity = CARRIED_OPACITY;

  const holder = document.createElement("div");
  holder.setAttribute("aria-hidden", "true");
  holder.style.position = "fixed";
  holder.style.top = "0";
  holder.style.left = "-10000px";
  holder.style.pointerEvents = "none";
  holder.append(copy);
  document.body.append(holder);
  event.dataTransfer.setDragImage(holder, event.clientX - box.left, event.clientY - box.top);
  setTimeout(() => {
    holder.remove();
  }, 0);
}

/**
 * One stop, and everything about it that can be changed where it is read.
 *
 * The arrival time is the loudest thing in the card, and the controls that
 * act on the whole stop, opening its place and taking it off the day, sit
 * directly under it: they are about the row rather than about anything inside
 * it. They are drawn at reduced weight until the pointer is over the card, and
 * they stay visible either way, because half the people using this are on a
 * phone and have no pointer to hover with.
 *
 * Moving the stop is done to the card itself. With a mouse the whole card is
 * the handle, so the pointer over it is a hand that grabs, closing while the
 * button is held, and over anything on it that can be pressed it is the hand
 * that points, as on every button; the card says what dragging it does as its
 * tooltip. A touch screen has no drag of its own, so there the tools carry a
 * grip that a finger carries the card by.
 */
export function StopCard({
  position,
  hovered,
  opened,
  onHover,
  onOpen,
  index,
  stop,
  waiting,
  address,
  note,
  openingHours,
  conflicts,
  actions,
  leaveAt,
  onAddNext,
  refused,
  dragging,
  dragOver,
  aimed,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: StopCardProps) {
  const card = useRef<HTMLElement | null>(null);
  /** Why the last thing set on the card went back, said at its foot. Nothing on it waits to be saved. */
  const refusal = useRefusal(card);
  /**
   * Whether the pointer is over one of the card's controls rather than the
   * card itself. The stop's marker on the map stays lit all the same, since
   * every control on the card but the slot under it is about this stop.
   */
  const { onControl, pointAt, leave } = useOnControl(card);
  /** The strip of days, which a card carried by a finger can be let go on too. */
  const dayDrop = useDayDrop();

  /**
   * Brought into the panel when the pointer finds it on the map, or a moving
   * pill in the place sheet is aimed at it, because a card lit up below the
   * fold is a card nobody sees light up. "nearest" moves the list by the
   * least it can, and not at all for a card already whole on screen.
   *
   * Not for the pointer on the card itself (see pointerOnTheDay): a card cut
   * off at the list's foot, brought in as the pointer came onto it, slid up
   * under the pointer, and the button it was going for was no longer there.
   *
   * A card sent back by a move that was refused is brought in the same way,
   * since a long move left it out of sight, with room under it for the reason
   * that is about to unfold there.
   */
  useEffect(() => {
    const fromTheMap = hovered && !pointerOnTheDay(card.current);
    if (fromTheMap || aimed || refused !== null) {
      card.current?.scrollIntoView({ block: "nearest" });
    }
  }, [hovered, aimed, refused]);

  const start = (event: DragEvent<HTMLElement>): void => {
    event.dataTransfer.effectAllowed = "move";
    // Copied before the card is faded in its place as the one being dragged.
    carrySeeThrough(event);
    onDragStart(index);
  };

  const over = (event: DragEvent<HTMLElement>): void => {
    if (actions === null) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    onDragOver(index);
  };

  /**
   * The grip under a finger. A pointer drags the card with the browser's own
   * drag, as above; a finger has none on most phones, so here the card goes
   * where the finger takes it, the card it is over is the one outlined, and
   * letting go drops it there. The day itself is told through the same calls
   * the browser's drag makes, so a move is settled in one place however it
   * was made. A press that goes nowhere is only a press.
   */
  const carry = useRef<Carry | null>(null);
  const [lift, setLift] = useState<number | null>(null);
  /**
   * Where the card was when a finger let it go somewhere else, until it has
   * been drawn where it went. A stop let go over the last card lands after
   * it, which near the foot of the window is under the foot of the window, so
   * once it is there it is brought into sight, by the least the page can move.
   */
  const landing = useRef<number | null>(null);
  useEffect(() => {
    if (landing.current !== null && landing.current !== index) {
      landing.current = null;
      card.current?.scrollIntoView({ block: "nearest" });
    }
  }, [index]);

  /**
   * The day drawn again under a card in the air, as the times of the last one
   * moved arrive, has its cards measured again where they now are. This one is
   * measured in its own place rather than where the finger has it.
   */
  useLayoutEffect(() => {
    const held = carry.current;
    const element = card.current;
    if (held === null || !held.carried || element === null) {
      return;
    }
    const { translate } = element.style;
    element.style.translate = "none";
    held.cards = spansBeside(element, held.scroller);
    element.style.translate = translate;
  }, [stop, index]);

  /** A card that goes while it is carried stops running the day on with it. */
  useEffect(
    () => () => {
      const held = carry.current;
      if (held !== null) {
        cancelAnimationFrame(held.frame);
      }
    },
    [],
  );

  /**
   * The card under the finger, or the day in the strip, and the card drawn as
   * far down as the finger has gone. Over a day, no card is the target: the
   * carried card is its own, which outlines nothing.
   */
  const follow = (held: Carry): void => {
    const scrolled = scrolledBy(held.scroller);
    setLift(held.y + scrolled - (held.fromY + held.fromScrolled));
    const day = dayUnder(held.x, held.y, daySpans());
    if (day !== held.overDay) {
      held.overDay = day;
      dayDrop.setOverDay(day);
    }
    const under = day === null ? cardUnder(held.y + scrolled, held.cards, held.over) : index;
    if (under !== held.over) {
      held.over = under;
      onDragOver(under);
    }
  };

  /** Every frame of a carry: the day runs on under a finger held near its edge. */
  const runOn = (): void => {
    const held = carry.current;
    if (held === null) {
      return;
    }
    const band = visibleBand(held.scroller);
    const by = edgeScroll(held.y, band.top, band.bottom);
    if (by !== 0) {
      scrollOn(held.scroller, by);
      follow(held);
    }
    held.frame = requestAnimationFrame(runOn);
  };

  const pickUp = (event: PointerEvent<HTMLButtonElement>): void => {
    const element = card.current;
    if (event.pointerType === "mouse" || actions === null || element === null) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const scroller = scrollerOf(element);
    carry.current = {
      pointer: event.pointerId,
      fromY: event.clientY,
      fromScrolled: scrolledBy(scroller),
      scroller,
      cards: spansBeside(element, scroller),
      carried: false,
      x: event.clientX,
      y: event.clientY,
      over: index,
      overDay: null,
      frame: 0,
    };
  };

  const move = (event: PointerEvent<HTMLButtonElement>): void => {
    const held = carry.current;
    if (held === null || event.pointerId !== held.pointer) {
      return;
    }
    held.x = event.clientX;
    held.y = event.clientY;
    if (!held.carried) {
      if (Math.abs(held.y - held.fromY) < CARRY_SLOP) {
        return;
      }
      held.carried = true;
      onDragStart(index);
      held.frame = requestAnimationFrame(runOn);
    }
    follow(held);
  };

  /** Let go: dropped where the finger is, or put back if the carry was cut off. */
  const letGo = (drop: boolean): void => {
    const held = carry.current;
    if (held === null) {
      return;
    }
    carry.current = null;
    cancelAnimationFrame(held.frame);
    setLift(null);
    if (!held.carried) {
      return;
    }
    if (drop && held.overDay !== null) {
      dayDrop.dropOnDay(held.overDay);
      onDragEnd();
    } else if (drop) {
      landing.current = held.over === index ? null : index;
      onDrop(held.over);
    } else {
      onDragEnd();
    }
  };

  /**
   * The next place offered under this card while it is the day's last,
   * unfolding as it becomes the last and folding away as a stop is added
   * after it, so the offer is seen to move down to the new last card rather
   * than jumping there.
   */
  const next = useFoldingValue(onAddNext === null ? null : "next", stop.stopId);

  /**
   * Where the stop being moved would go: the card a dragged one is over, or
   * the card a moving pill in the place sheet is aimed at, drawn the same,
   * since both are where the stop would land. Never the card being dragged.
   */
  const target = (dragOver || aimed) && !dragging;

  return (
    <article
      ref={card}
      data-stop-index={index}
      draggable={actions !== null && lift === null}
      onDragStart={start}
      onDragOver={over}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(index);
      }}
      onDragEnd={onDragEnd}
      onMouseEnter={() => {
        onHover(stop.stopId);
      }}
      onMouseOver={(event) => {
        pointAt(event.target);
      }}
      onMouseLeave={() => {
        onHover(null);
        leave();
      }}
      /* Carried by a finger, the card itself goes with it, over the rest of
         the day and under the strip of days, lifted onto the shadow of what
         floats; the browser's drag carries a picture of it instead, and
         leaves the card faded where it was. */
      style={lift === null ? undefined : { translate: `0 ${String(lift)}px` }}
      /* The whole card is what a mouse drags, so it is the card that says so:
         the tooltip over it, where the grip's used to be, and the hand that
         grabs. Buttons keep the hand that points, which every button is given
         in globals.css; a field keeps the text cursor it would have had, since
         the grab hand is inherited and a field asks for none of its own. What
         can be pressed on the card clears the tooltip for itself, below, so
         it is never said over a control that does something else. */
      title={actions === null ? undefined : "Drag to reorder, or onto another day"}
      className={`day-stop grid grid-cols-[30px_minmax(0,1fr)] gap-x-[13px] rounded-row border px-4 py-[13px] ${
        actions === null ? "" : "cursor-grab active:cursor-grabbing [&_textarea]:cursor-text"
      } ${refused === null ? "" : "scroll-mb-16"} ${
        lift !== null ? "relative z-[5] shadow-md" : dragging ? "opacity-35" : ""
      } ${
        /*
         * Where the stop would land: sunk, as a day in the strip is under a
         * drop, with the accent's dash at a drop's width for its edge, drawn
         * just inside the card in place of its hairline, which goes clear
         * under it. One line, as a day's is. A solid edge in the accent with
         * a dashed ring three pixels out around it drew the place twice, and
         * the card's ring and a day's never matched. Over the open card's
         * colours too, while something is let go on it.
         */
        target
          ? "border-transparent bg-paper-sunken outline-2 -outline-offset-2 outline-dashed outline-terracotta"
          : /*
             * Open in the place sheet beside the map: the tint of the accent
             * inside a 2px edge of it, which is how a leg's panel marks the
             * way in use, so the card the sheet is about is found at a glance
             * from the sheet. The second pixel of the edge is a ring inside
             * the first rather than a wider border, so nothing on the card
             * moves, and a ring rather than a shadow, so the lift of a card
             * carried by a finger is still drawn. It holds under the pointer,
             * here or on the map: being open says more than being pointed
             * at, and the marker is lit for it already.
             */
            opened
            ? "border-terracotta bg-terracotta-100 inset-ring inset-ring-terracotta"
            : /*
               * Under the pointer here, or under the pointer on the map. A
               * place is a card and a marker at once, and pointing at either
               * has to say which one the other is, or the two panes are two
               * lists that happen to be side by side. Not while the pointer
               * is on one of the card's controls, which answers it on its own.
               */
              hovered && !onControl
              ? "border-terracotta/55 bg-paper-sunken"
              : "border-rule bg-paper-raised"
      }`}
    >
      {/* The disc on its own, with nothing drawn under it: the thread the day
          hangs on runs down the legs between the cards and stops at their
          edges, as the design file draws it. */}
      <span className="grid h-[30px] w-[30px] place-items-center rounded-pill bg-terracotta font-display text-body/none font-semibold text-paper tabular-nums">
        <span aria-hidden="true">{position}</span>
        <span className="sr-only">Stop {position}</span>
      </span>

      {/* The blocks of the card, spaced once. Each of them carries the
          leading its own type step brought with it, so a gap wide enough to
          separate two boxes separates the words inside them by a good deal
          more, and the card was mostly air. The address keeps its leading
          whatever else goes: it is where the stacked marks of a Vietnamese
          street name land, and nothing here is worth clipping one. */}
      <div className="flex min-w-0 flex-col gap-2">
        {/* The name and the address on the left, and on the right the times
            with the tools just under them, the column an end of the day keeps
            too. The tools stay under the times however many lines the name
            and the address run to, rather than dropping to the address's row
            when a long name takes two; the address keeps to the name's width
            beside them. The name comes first in the page, so it is what is
            read out first. */}
        <div className="flex items-start gap-[10px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
            {/* The level under the trip's name, which heads the page: a day's
                stops are what the page is made of, as an empty day's words are. */}
            <h2 className="min-w-0 font-display text-place text-ink">{stop.placeName}</h2>
            {address === null ? null : (
              // Secondary text, as an address is everywhere else: ink-muted
              // reads at 5.5:1 on the card, ink-faint, which is for
              // placeholders, at 3.7, under the 4.5 text this size needs.
              <p className="min-w-0 text-meta text-ink-muted">{address}</p>
            )}
          </div>

          {/* The tools stand 5px under a time that can be set, clear of the
              24px its pill takes, and 2px under one that is only read. */}
          <div
            className={`flex flex-none flex-col items-end ${leaveAt === null ? "gap-[2px]" : "gap-[5px]"}`}
          >
            {/* Read, never set, but for one: every time on the day follows
                from when it leaves, worked out through the legs and the stays,
                so the one clock to change is that one, set where it shows.
                With no start point that is this card's arrival on the first
                card, which then comes as the pill that sets it. In the accent,
                a shade down for text at this size: the time is the loudest
                thing on the card, and it is warm rather than black beside the
                disc that shares its colour.

                Both ends of the stay rather than only its beginning. When you
                get somewhere is half of what a stop is; the other half is when
                you are done with it, and it was only ever readable by adding
                the stay underneath to the time above it. The arrow is the same
                one the starter page puts between the two ends of a trip, and
                stands as far off the pill as off a plain time.

                While they are being worked out again they are the last ones
                known, faint. A stop just put on the day has none to show, and
                the leg over it says why: their room is kept for them, as wide
                as two times and their arrow, so the name beside them does not
                break again as they arrive.

                A div rather than a paragraph, because the pill hangs its picker
                from itself and a paragraph may not hold one. */}
            <div
              title={leaveAt === null ? undefined : ""}
              className={`flex items-center gap-[5px] font-display text-time whitespace-nowrap text-terracotta-700 tabular-nums ${
                waiting ? `min-h-4 min-w-[98px] justify-end ${LAST_KNOWN}` : ""
              }`}
            >
              {leaveAt === null && stop.arrival === null ? (
                waiting ? (
                  <span className="sr-only">Working out the time</span>
                ) : (
                  "Time not known"
                )
              ) : (
                <>
                  {leaveAt ?? (stop.arrival === null ? null : formatDayTime(stop.arrival))}
                  {stop.departure === null ? null : (
                    <>
                      <ArrowRightIcon
                        size={13}
                        strokeWidth={2.5}
                        aria-hidden="true"
                        className="shrink-0 text-terracotta-700/65"
                      />
                      <span className="sr-only">to</span>
                      {formatDayTime(stop.departure)}
                    </>
                  )}
                </>
              )}
            </div>

            <div
              /* Whole under the pointer on the card, as the card sinks, and
                  under the pointer on the tools themselves; not under the
                  pointer on another of the card's controls, which is all
                  that answers it then. */
              className={`-mr-[5px] -mb-px flex items-center hover:opacity-100 focus-within:opacity-100 ${
                hovered && !onControl ? "opacity-100" : "opacity-55"
              }`}
            >
              {/* For anyone reading, not only whoever can edit: what a place
                  is like is the question the people travelling ask too. */}
              <AboutPlaceButton name={stop.placeName} onOpen={onOpen} />
              {actions === null ? null : (
                <>
                  {/* A handle, not a shortcut, and only where the device is
                      worked by a finger: with a mouse the card itself is
                      dragged, and the grip was a second way to do the one
                      thing. The arrow keys are left to the page, so a card
                      under the pointer still scrolls. Under a finger it
                      carries the card, and the page does not scroll from it,
                      which is what lets the finger move the card rather than
                      the day. */}
                  <button
                    type="button"
                    title="Drag to reorder, or onto another day"
                    aria-label={`Move ${stop.placeName} by dragging it`}
                    onPointerDown={pickUp}
                    onPointerMove={move}
                    onPointerUp={() => {
                      letGo(true);
                    }}
                    onPointerCancel={() => {
                      letGo(false);
                    }}
                    // After a let go has been dealt with this finds nothing to
                    // do; before one, the browser took the finger away.
                    onLostPointerCapture={() => {
                      letGo(false);
                    }}
                    className={`${TOOL} cursor-grab touch-none active:cursor-grabbing pointer-fine:hidden`}
                  >
                    <GripIcon size={TOOL_GLYPH.grip} />
                  </button>
                  {/* The card goes as this is pressed, and the next one's
                      cross comes up under the pointer, so the second press of
                      a double press is never taken for one on that card. */}
                  <button
                    type="button"
                    onClick={(event) => {
                      if (event.detail < 2) {
                        actions.removeStop({ stopId: stop.stopId });
                      }
                    }}
                    title="Remove"
                    aria-label={`Remove ${stop.placeName} from this day`}
                    className={TOOL}
                  >
                    <CloseIcon size={TOOL_GLYPH.close} strokeWidth={TOOL_GLYPH.stroke} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div title="" className="flex flex-wrap items-center gap-3">
          {/* How long the stop lasts: words for a reader, and for an editor
              the pill that opens the hours and minutes, which is the one
              number on the card a person actually sets. */}
          {actions === null ? (
            <span className="text-meta/none text-ink-muted">
              Stay for {formatDuration(stop.stayMinutes)}
            </span>
          ) : (
            <StayPicker
              placeName={stop.placeName}
              value={stop.stayMinutes}
              onChoose={(stayMinutes) => {
                actions.setStay({ stopId: stop.stopId, stayMinutes }, refusal.asked());
              }}
            />
          )}

          {openingHours === null ? null : (
            <span className="flex items-center gap-[5px] text-micro text-ink-muted tabular-nums">
              <ClockIcon size={12} className="shrink-0" />
              {openingHours}
            </span>
          )}
        </div>
        <ConflictNotices stopId={stop.stopId} conflicts={conflicts} gap={8} waiting={waiting} />

        {/* Laid out as if the wrapper were not there, since the note's
            offer keeps to its own width in the card's column. */}
        <div title="" className="contents">
          <StopNote
            placeName={stop.placeName}
            note={note}
            enterSaves
            onSave={
              actions === null
                ? null
                : (written) => {
                    const answer = refusal.asked();
                    void actions
                      .setNote({ stopId: stop.stopId, note: written })
                      .then(({ error }) => answer(error));
                  }
            }
          />
        </div>

        <Unfolding value={refusal.words ?? refused} gap={8} inSight className="scroll-mb-4">
          {(words) => <Notice role="alert">{words}</Notice>}
        </Unfolding>

      </div>

      {/* The next stop, where it would go: the number it would get, drawn
          dashed in the discs' column under this card's disc, with nothing
          drawn between them, as nothing is drawn under any disc, and beside
          it the words on the left edge of the name above. The time is when
          this stop is left, which is when the way to the next one would
          begin, not when that one would start: the leg between them comes
          first. One button for the row, so the whole of it can be pressed.

          A second row of the card's grid, set as far below the body as the
          body is from the card's edge. Everything in it is drawn the way the
          same thing already is on the card. The ring is a pixel, dashed, in
          the accent at the weight a hovered card's edge is drawn. It was the
          thread bent round for a while, two pixels at the whole accent, and
          it was the heaviest line on the card by twice. The digit is the
          disc's. The
          words are at the stay's step, and the time at the step the opening
          hours are in, since both are the small print of the stop. The time
          sits as far in from the right as the stay's own words do from its
          edge.

          Under the pointer the row takes the fill the card's other controls
          take under the pointer, as a pill from the ring's left edge to where
          the times end, and the ring's dash takes the whole accent, as every
          dashed control's does; the words stay as they are. With the
          keyboard on it the focus ring draws that same pill and there is no
          fill, as on every other control. The card under it does not sink,
          as it does not under any of its controls, and this stop's marker on
          the map lets go as well, which it does under no other: the slot is
          about the stop after this one.

          The press does not take focus. A note field left open and empty
          above it closes when it loses focus, and the row it leaves is
          shorter than the field, so if the press moved focus the slot would
          jump up under the pointer before the release and the click would
          land on nothing. Keeping focus where it is lets the click arrive,
          and moving to the search field then closes the note as before. It
          also keeps a press here from starting a drag of the card. */}
      {next.shown === null ? null : (
        <Fold className="col-span-2" fold={next.fold} onDone={next.done}>
          <button
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
            }}
            onMouseEnter={() => {
              onHover(null);
            }}
            onMouseLeave={() => {
              onHover(stop.stopId);
            }}
            onClick={onAddNext ?? undefined}
            title=""
            // Its words begin with everything it shows, in the order it is
            // read, as a phone's slot's do: "Add a place from 10:38".
            aria-label={
              stop.departure === null || waiting
                ? `Add a place as stop ${String(position + 1)}`
                : `Add a place from ${formatDayTime(stop.departure)}, as stop ${String(position + 1)}, after leaving ${stop.placeName}`
            }
            className="group/next mt-[13px] grid w-full grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-x-[13px] rounded-pill pr-[10px] text-left hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
          >
            {/* The number is drawn by the stylesheet rather than written in
                the page: it says again what the name says, "as stop 4", and
                written first it came before the words the button is found by. */}
            <span
              aria-hidden="true"
              data-number={position + 1}
              className="grid h-[30px] w-[30px] place-items-center rounded-pill border border-dashed border-terracotta/55 font-display text-body/none font-semibold text-terracotta-700 tabular-nums group-hover/next:border-terracotta before:content-[attr(data-number)]"
            />
            <span className="text-small/none font-semibold text-terracotta-700">
              Add a place
            </span>{" "}
            {stop.departure === null ? null : (
              <span
                className={`text-micro/none whitespace-nowrap text-ink-muted tabular-nums ${
                  waiting ? LAST_KNOWN : ""
                }`}
              >
                from {formatDayTime(stop.departure)}
              </span>
            )}
          </button>
        </Fold>
      )}
    </article>
  );
}
