"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { TravelMode } from "@/core/model/leg";
import type { ComputedLeg } from "@/core/time/compute-day";
import { formatDuration } from "@/core/time/minutes";
import { ArrowUpRightIcon, ChevronDownIcon, ChevronUpIcon } from "@/ui/icons";
import type { LegOption, PlannedLeg } from "./compute-trip";
import { formatDistance } from "@/core/model/distance";
import type { DayActions } from "./day-actions";
import {
  LAST_KNOWN,
  legColor,
  legDisc,
  MODE_ICON,
  MODE_WORDS,
  WORKING_OUT_THE_WAY,
} from "./leg-marks";
import { pointerOnTheDay } from "./stop-card";
import { useRefusal } from "./unsaved/use-refusal";
import { Notice } from "@/ui/notice";
import { Unfolding } from "@/ui/fold";
import "./leg-row.css";

interface LegRowProps {
  readonly leg: ComputedLeg;
  /** Every way of covering this leg, and which one the day is using. */
  readonly planned: PlannedLeg;
  /**
   * Whether it is set out on at another moment than it was answered for, so
   * what public transport takes is the last time known, and being asked again.
   */
  readonly retimed: boolean;
  /** Whether the pointer is on this leg, here or on the route on the map. */
  readonly hovered: boolean;
  readonly onHover: (legIndex: number | null) => void;
  /** Null for a reader who holds no edit token, who sees the row and no choice. */
  readonly onChange: DayActions["changeLegMode"] | null;
}

function Option({
  option,
  chosen,
  lastKnown,
  onPick,
}: {
  readonly option: LegOption;
  readonly chosen: boolean;
  /** Whether how long it takes is the last time known, and being worked out again. */
  readonly lastKnown: boolean;
  readonly onPick: () => void;
}) {
  const Icon = MODE_ICON[option.mode];
  /** No route this way, so there is nothing to choose. */
  const unavailable = option.durationMinutes === null;
  /**
   * A mode with no route is not how you are getting there, whatever the day has
   * stored. It can be the one on the stop, from before a reorder or from a
   * default, and marking it as the choice would say a journey is settled that
   * cannot be made at all.
   */
  const isChosen = chosen && !unavailable;

  return (
    <button
      type="button"
      onClick={onPick}
      disabled={unavailable}
      aria-pressed={isChosen}
      /*
       * The one in use is filled with the accent's lightest tint inside a
       * 2px edge of the accent, with its dot filled, as the phone's sheet
       * marks the way in use, so the same choice looks the same on both.
       * Raised paper inside a thinner line was the lightest grey in a grey
       * panel, and the choice had to be found by its outline alone. The
       * second pixel of the edge is drawn inside the first rather than as a
       * wider border, so the tile's words sit where the others' do and the
       * times stay level across the row.
       *
       * The rest sit straight on the panel's grey behind a hairline, and go
       * a step darker under the pointer, as the pill above them does: a
       * hairline that only darkened was too little to see.
       */
      /*
       * The tile's rows are the panel's rows: the glyph, the name, the time
       * and the distance each sit on a row shared with the tiles either
       * side, so a name that runs to two lines in one tile makes the row two
       * lines tall in all of them and the times stay level. Comparing those
       * is the whole of what the panel is opened for. When no name wraps
       * the row is one line and nothing is held open for a second.
       */
      className={`row-span-4 grid min-w-0 grid-rows-subgrid items-start justify-items-start gap-y-[5px] rounded-chip border px-[10px] pt-[11px] pb-3 text-left disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${
        isChosen
          ? "border-terracotta bg-terracotta-100 shadow-[inset_0_0_0_1px_var(--color-terracotta)]"
          : unavailable
            ? "border-rule bg-transparent"
            : "border-rule bg-transparent enabled:hover:border-neutral-400 enabled:hover:bg-neutral-300"
      }`}
    >
      <span
        className={`flex w-full items-center justify-between ${
          isChosen ? "text-ink" : "text-ink-muted"
        }`}
      >
        <Icon size={17} strokeWidth={2.4} />
        <span
          aria-hidden="true"
          className={`h-[13px] w-[13px] rounded-pill border-[1.5px] ${
            isChosen
              ? "border-terracotta bg-terracotta"
              : "border-rule-strong bg-transparent"
          }`}
        />
      </span>
      <span className="min-w-0 text-micro/[1.2] font-semibold text-ink-muted [overflow-wrap:anywhere]">
        {MODE_WORDS[option.mode]}
      </span>
      {/* The time on its own line in the display face, the one promoted
          number on the tile, and how far under it in body text at the quiet
          tier: two facts, the second qualifying the first. The weight is
          stated because a step with its leading turned off loses the weight
          the scale gives it. */}
      <span
        className={`font-display text-place/none font-semibold tracking-[-0.01em] text-ink tabular-nums [overflow-wrap:anywhere] ${
          lastKnown && !unavailable ? LAST_KNOWN : ""
        }`}
      >
        {unavailable
          ? "Unavailable"
          : `${option.rough ? "about " : ""}${formatDuration(option.durationMinutes ?? 0)}`}
      </span>
      {option.distanceMeters === null ? null : (
        <span className="text-meta/[1.2] text-ink-muted tabular-nums">
          {formatDistance(option.distanceMeters)}
        </span>
      )}
    </button>
  );
}

/**
 * The way to this leg in Google Maps, at the end of its line.
 *
 * The leg is timed for the moment the day plans to set out on it, but the
 * minute a service leaves and the traffic on the road are not here. The link
 * is where they are: the same two places and the same way between them,
 * opened in Google Maps with "depart at" already set to that moment, so the
 * timetable for public transport, the traffic for a drive, and for a walk the
 * same route with turn by turn directions on it are all for the day planned
 * rather than for now.
 *
 * Named for where it goes, with an arrow going up and out, since the arrow
 * says it leaves for somewhere else. It said "Live times" until someone
 * trying the planner could not tell what that meant: the words said neither
 * what opens nor where, a drive or a walk has no times to be live, and what
 * opens is the day planned rather than now. What Google Maps does with two
 * places is already known. Under the pointer it says what it opens, "Google
 * Maps directions", and those are the words it is read out with. Named by its
 * title alone, the words on it hidden from a screen reader, which would
 * otherwise hear the name from the words and then the title over again as a
 * description. The name begins with the words on it, so it is still found by
 * them.
 */
function GoogleMapsLink({ href }: { readonly href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Google Maps directions"
      className="ml-auto flex shrink-0 items-center gap-1 rounded-pill text-body/none font-semibold whitespace-nowrap text-terracotta-700 hover:text-terracotta-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
    >
      <span aria-hidden="true">Google Maps</span>
      <ArrowUpRightIcon size={13} strokeWidth={2.75} />
    </a>
  );
}

/**
 * How you get from one stop to the next, on the thread that joins them.
 *
 * Closed, it is one line hung on the thread: the way's glyph on a disc, and
 * beside it the way in words, how long it takes and how far, and the link to
 * it in Google Maps. Open, it is every other way of covering the same ground
 * with what each one costs in time, so the choice is made by reading the
 * alternatives rather than by trying them one at a time.
 *
 * Choosing leaves the panel open. The outline moves to what was picked as it is
 * pressed and the times down the rest of the day move with it, both of which
 * are worth seeing before deciding whether that is the mode you wanted, and
 * trying a second one should not mean opening the panel again, or waiting for
 * the first. Collapse is what closes it, as the way's name above it does too.
 */
export function LegRow({
  leg,
  planned,
  retimed,
  hovered,
  onHover,
  onChange,
}: LegRowProps) {
  const [open, setOpen] = useState(false);
  const row = useRef<HTMLDivElement | null>(null);
  const refusal = useRefusal(row);
  /** The pill that opens the ways, which Escape hands the focus back to. */
  const toggleButton = useRef<HTMLButtonElement | null>(null);
  /** The panel of ways, which stays in the page folded, so the pill can name it. */
  const panelId = useId();

  /**
   * Brought into the panel when the pointer finds this leg on the map, the
   * same way a card is, and only then: not for the pointer on the leg itself,
   * where a leg cut off at the list's foot slid up under the pointer and took
   * its way's pill and its link out from under it (see pointerOnTheDay).
   */
  useEffect(() => {
    if (hovered && !pointerOnTheDay(row.current)) {
      row.current?.scrollIntoView({ block: "nearest" });
    }
  }, [hovered]);
  const Icon = MODE_ICON[leg.mode];

  const choose = (mode: TravelMode): void => {
    if (onChange !== null && mode !== planned.chosen) {
      onChange({ stopId: stopIdOf(planned), mode }, refusal.asked());
    }
  };

  /**
   * A leg nobody can cover this way does not name the way. The mode on it is
   * whatever the day has stored, from a default or from before a reorder, and
   * putting "Walk" in front of "Unavailable" reads as a choice that was made
   * rather than one still to make.
   */
  const covered = leg.durationMinutes !== null;
  const anyWay = planned.options.some((option) => option.durationMinutes !== null);
  /** The way in use was not found by the provider, so its time is a guess from the distance. */
  const rough = planned.options.some((option) => option.mode === leg.mode && option.rough);
  /** The way in use runs to a timetable, and is being looked up again for when it is now caught. */
  const faint = retimed && leg.mode === "transit" ? LAST_KNOWN : "";

  /**
   * How long and how far as one quiet run of words, "48 min · 45 km": the two
   * facts the way comes to, after the way itself.
   */
  const facts = [
    `${rough ? "about " : ""}${formatDuration(leg.durationMinutes ?? 0)}`,
    ...(leg.distanceMeters === null ? [] : [formatDistance(leg.distanceMeters)]),
  ].join(" · ");

  /**
   * What opens the other ways, for someone who may change it: the way's name
   * with a chevron pointing where the panel goes, on a pill the shape of the
   * stay's pill on the card, so the two things on the day that open to be
   * changed are found the same way. It was the bare name, a pill only under
   * the pointer, which left nothing to say it could be pressed until it was
   * pointed at. On a leg with no way, "Change" in its place, since the leg
   * does not name a way it cannot be covered by.
   *
   * In the warm grey a leg is drawn in, the grey of the phone's leg discs,
   * and not in the raised cream of the cards: in cream it read as a small
   * card, one more stop. Under the pointer it goes a step darker, and stays
   * so while the panel is open, rather than taking the accent edge a card
   * and the stay's pill take, which would say it was one of them.
   *
   * The chevron turns over as the panel unfolds and back as it folds, over
   * the fold's own 200ms, as the export's page setup's does, rather than
   * being swapped for one pointing the other way.
   */
  const toggle =
    onChange === null ? null : (
      <button
        type="button"
        ref={toggleButton}
        onClick={() => {
          setOpen(!open);
          refusal.clear();
        }}
        aria-expanded={open}
        aria-controls={panelId}
        title="Change how you get there"
        className={`flex h-8 shrink-0 items-center gap-2 rounded-pill border pr-[10px] pl-3 text-small/none font-semibold whitespace-nowrap text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${
          open
            ? "border-neutral-400 bg-neutral-300"
            : "border-neutral-300 bg-neutral-200 hover:border-neutral-400 hover:bg-neutral-300"
        }`}
      >
        {covered ? MODE_WORDS[leg.mode] : "Change"}
        <ChevronDownIcon
          size={12}
          strokeWidth={2.75}
          className={`shrink-0 text-ink-muted transition-transform duration-200 ease-out motion-reduce:transition-none ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
    );

  return (
    /*
     * The stop card's grid, set a step to the left of it. The thread runs
     * down the margin outside the cards, thirteen pixels nearer the edge than
     * their discs, which is how the design file draws it and what makes a leg
     * read as the space between two cards rather than as a third column of
     * them. The words on the leg move with the line, so the way's name lands
     * on the edge the stops' names keep a step in from.
     *
     * The thread is the row's full height less a hair at each end, so the
     * line reads as one from the card above to the card below. The space
     * above and below the words is the row's own, which is what lets the
     * thread run through it: a margin would have been a gap in the line.
     *
     * Under the pointer, here or on the map, the whole row lights the leg's
     * line on the map, and the disc takes a ring of its ink, as the line on
     * the map is drawn heavier.
     */
    <div
      ref={row}
      // Escape folds the ways back into the line, from the pill or from
      // anywhere in them, and hands the focus to the pill: one layer per
      // press, as the questions over the page take it. The panel stays open
      // as the keys go on past it, as it does for a press elsewhere, since
      // it opens in the day rather than over it.
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        toggleButton.current?.focus();
      }}
      onMouseEnter={() => {
        onHover(leg.index);
      }}
      onMouseLeave={() => {
        onHover(null);
      }}
      className="grid grid-cols-[30px_minmax(0,1fr)] gap-x-[13px] pr-[17px] pl-1"
    >
      <div className="relative flex justify-center py-[2px]">
        <span className="thread" aria-hidden="true" />
        {/* The glyph on a disc hung on the thread, level with the words, in
            the leg's own ink, the ink its line on the map is drawn in, so the
            two are matched by eye across the page. Smaller than a stop's
            number and never terracotta on its own, so it reads as a way
            between two stops rather than as a third one. The wash is laid
            over the panel's ground rather than over nothing, so the disc is
            solid and the thread passes behind it, as a bead on a string. A
            leg with no way has no line on the map, and no disc. */}
        {covered ? (
          <span
            aria-hidden="true"
            style={{
              ...legDisc(leg.index, "var(--color-paper-sunken)"),
              boxShadow: hovered ? `0 0 0 2px ${legColor(leg.index)}` : undefined,
            }}
            className="absolute top-4 grid h-[26px] w-[26px] place-items-center rounded-pill"
          >
            <Icon size={15} strokeWidth={2.4} />
          </span>
        ) : null}
      </div>

      <div className="min-w-0 py-[13px]">
        {/* One line, as deep as the way's pill, with the disc beside it
            level with the middle of it: the way, then how long and how far,
            quietly, and Google Maps on the times' right edge. Thirteen
            pixels above and below, so a 32px pill keeps the leg 58px from
            card to card, as it was when the way was bare words; a reader,
            who gets no pill, gets the same depth, so the disc is level for
            both. It wraps rather than cutting anything short on a narrow
            panel, the link going to the right of a line of its own. */}
        <div className="flex min-h-8 flex-wrap items-center gap-x-[10px] gap-y-[6px]">
          {covered ? (
            <>
              {toggle ?? (
                <span className="text-body/none font-semibold whitespace-nowrap text-ink">
                  {MODE_WORDS[leg.mode]}
                </span>
              )}
              <span
                className={`text-body/none whitespace-nowrap text-ink-muted tabular-nums ${faint}`}
              >
                {facts}
              </span>
              {planned.directions === null ? null : <GoogleMapsLink href={planned.directions} />}
            </>
          ) : (
            <>
              {/* What was looked for and not found, then what to do: the way
                  the day has stored for this leg does not run at this time,
                  and the panel the way's toggle opens offers the ones that
                  do. */}
              <span className={`text-small/none text-ink-muted ${faint}`}>
                {anyWay
                  ? `No ${MODE_WORDS[leg.mode].toLowerCase()} at this time.${onChange === null ? "" : " Choose another way."}`
                  : "No way to get there"}
              </span>
              {toggle}
            </>
          )}
        </div>

        {/* Said under the line, as a conflict is, so a guess is never read as
            a timetable: what was not found, then what the number is instead. */}
        <Unfolding
          value={
            covered && rough
              ? `No ${MODE_WORDS[leg.mode].toLowerCase()} route was found here. The time is a guess from the distance.`
              : null
          }
        >
          {(words) => (
            <Notice shape="note" className="mt-2">
              {words}
            </Notice>
          )}
        </Unfolding>

        {onChange === null ? null : (
          /* Unfolding from the line and folding back into it (see
             leg-row.css), so it stays in the page while folded. The room
             above it is its own margin, inside the part that folds.

             In the pill's grey, so the pill and what it opens read as one
             thing: the pill's own grey inside an edge the grey of its own
             edge. It was the panel's ground, which left the pill a grey
             button over a panel that belonged to the page. Its own
             scrollbar on a short window, so a panel too tall to fit
             scrolls inside itself rather than pushing the day down past it. */
          <div className="leg-fold" data-open={open ? "" : undefined}>
            <div>
              <div
                id={panelId}
                className="scroll-quiet mt-3 max-h-[50vh] overflow-y-auto rounded-panel border border-neutral-300 bg-neutral-200 px-[14px] pt-[13px] pb-[14px]"
              >
                <div className="mb-[11px] flex items-baseline gap-2">
                  {/* No distance beside the heading: every way of covering the
                      leg is about to say its own, and they are not all the same. */}
                  <p className="text-small/none font-semibold text-ink-muted">How you get there</p>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                    }}
                    className="ml-auto flex items-center gap-1 rounded-pill px-1 py-[2px] text-micro/none font-semibold text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                  >
                    Collapse
                    <ChevronUpIcon size={13} strokeWidth={2.75} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                  {planned.options.map((option) => (
                    <Option
                      key={option.mode}
                      option={option}
                      chosen={option.mode === planned.chosen}
                      lastKnown={retimed && option.mode === "transit"}
                      onPick={() => {
                        choose(option.mode);
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Under the panel rather than in it: the panel may have been folded
            away since the way was chosen, and on a short window it scrolls
            inside itself. Folded, this is under the line. */}
        <Unfolding value={refusal.words} inSight className="scroll-mb-4">
          {(words) => (
            <Notice role="alert" className="mt-2">
              {words}
            </Notice>
          )}
        </Unfolding>
      </div>
    </div>
  );
}

/**
 * A leg being worked out, between two places a change has just put one after
 * the other: the thread running on from card to card, and beside it the one
 * line saying so. No disc and no way's name, as on a leg that cannot be made,
 * since no way is settled yet and the map has no line for it either. As deep
 * as a leg with its way on it, so nothing on the day moves as the answer lands.
 */
export function LegRowWaiting() {
  return (
    <div className="grid grid-cols-[30px_minmax(0,1fr)] gap-x-[13px] pr-[17px] pl-1">
      <div className="flex justify-center py-[2px]">
        <span className="thread" aria-hidden="true" />
      </div>
      <p className="flex min-h-[58px] min-w-0 items-center text-small text-ink-muted">
        {WORKING_OUT_THE_WAY}
      </p>
    </div>
  );
}

/** Null means the leg out to where the day ends, which the day itself owns. */
function stopIdOf(planned: PlannedLeg): string | null {
  return planned.target.kind === "stop" ? planned.target.stopId : null;
}
