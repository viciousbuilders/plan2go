"use client";

import type { ReactNode } from "react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useFoldingValue } from "./use-folding";

/** Which way something is folding: open into the page, or shut out of it. */
export type FoldWay = "in" | "out";

/**
 * The time a fold takes, the 200ms easing out that a leg's ways and the
 * export's page setup open and shut over.
 */
const TIMING: KeyframeAnimationOptions = { duration: 200, easing: "ease-out", fill: "forwards" };

interface FoldProps {
  /** Where its box sits in what holds it, a column of a grid, say. */
  readonly className?: string;
  /**
   * Unfolding from nothing to all of it, folding from all of it to nothing,
   * or still. Each is begun as it is set: a fold begun is never begun again
   * by the same value set a second time.
   */
  readonly fold: FoldWay | null;
  /** Told once it has unfolded, or folded away, for whoever holds it to let go of it. */
  readonly onDone?: (way: FoldWay) => void;
  /**
   * The gap its container keeps between it and what is before it, which a
   * box at nothing would still be held apart by: folded in from it and out
   * to it, so what is beside it closes up wholly. Nothing, where the room
   * round it is its own margin, which it folds with it.
   */
  readonly gap?: number;
  /**
   * Kept in sight as it unfolds, by the least whatever it scrolls in can move:
   * for something just put on the end of a list longer than its box, which
   * would otherwise arrive where nobody is looking.
   */
  readonly inSight?: boolean;
  readonly children: ReactNode;
}

/**
 * Something that unfolds into the page as it arrives and folds back out of
 * it as it goes, rather than appearing or going in one frame and moving
 * everything under it at once: a stop on a day, a note, a warning. Its
 * height goes from nothing to all of it, or back, by the grid row it stands
 * in going from `0fr` to `1fr`, as a leg's ways and the export's page setup
 * do, so nothing has to know how tall it is, and whatever is under it moves
 * down or up with it. Nothing else moves, and no opacity.
 *
 * Folding away, nothing in it answers: it is on its way off the page.
 *
 * Cut to itself only while it moves, and cut rather than scrolled, so a field
 * in it taking the focus as it unfolds cannot be scrolled out of its place.
 * Still, it is a box like any other and cuts nothing, a shadow or a ring or
 * a panel hanging from it included.
 *
 * Moved by the browser's own animations rather than a stylesheet's, which
 * run whether or not what moves is drawn: the desk's day and a phone's are
 * both in the page, one of them hidden, and a stylesheet's animation never
 * runs, or ends, in the one that is hidden. A reader who has asked for less
 * motion is shown it at once.
 */
export function Fold({
  className,
  fold,
  onDone,
  gap = 0,
  inSight = false,
  children,
}: FoldProps) {
  const outer = useRef<HTMLDivElement | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useLayoutEffect(() => {
    const box = outer.current;
    const inner = box?.firstElementChild;
    if (fold === null || box === null || !(inner instanceof HTMLElement)) {
      return;
    }
    const followed = inSight && fold === "in";
    const bringIntoSight = (): void => {
      if (followed) {
        box.scrollIntoView({ block: "nearest" });
      }
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      bringIntoSight();
      done.current?.(fold);
      return;
    }
    const still = (): void => {
      box.style.display = "";
      inner.style.minHeight = "";
      inner.style.overflow = "";
    };
    box.style.display = "grid";
    inner.style.minHeight = "0";
    inner.style.overflow = "clip";
    const shut = { gridTemplateRows: "0fr", marginTop: `${String(-gap)}px` };
    const open = { gridTemplateRows: "1fr", marginTop: "0px" };
    const motion = box.animate(fold === "in" ? [shut, open] : [open, shut], TIMING);
    // Frame by frame, since it can only be scrolled to as far as it has grown.
    let frame = 0;
    const follow = (): void => {
      bringIntoSight();
      frame = requestAnimationFrame(follow);
    };
    if (followed) {
      follow();
    }
    motion.onfinish = () => {
      cancelAnimationFrame(frame);
      if (fold === "in") {
        motion.cancel();
        still();
        bringIntoSight();
      }
      done.current?.(fold);
    };
    return () => {
      cancelAnimationFrame(frame);
      motion.cancel();
      still();
    };
  }, [fold, gap, inSight]);

  return (
    <div ref={outer} className={className} inert={fold === "out"}>
      <div>{children}</div>
    </div>
  );
}

interface UnfoldingProps {
  /** The words shown, a warning or an error say, or null for nothing. */
  readonly value: string | null;
  /**
   * Whose it is, another day's say: one there as another is opened is drawn
   * at once rather than unfolded, since it was not just added.
   */
  readonly scope?: string;
  /** The gap what holds it keeps before it, folded in from and out to (see Fold). */
  readonly gap?: number;
  /** Kept in sight as it unfolds (see Fold), for words that come when nobody is waiting for them. */
  readonly inSight?: boolean;
  readonly className?: string;
  /** Draws it, from the words it is shown with, the last ones while it folds away. */
  readonly children: (value: string) => ReactNode;
}

/**
 * One thing that is there or not, unfolding as it comes and folding away as
 * it goes, drawn as it last was until it has: a warning, an error under what
 * it is about. A new value in place of one already there takes its place
 * where it stands. Kept in the page whether or not anything is shown, which
 * is what lets it fold away.
 */
export function Unfolding({
  value,
  scope = "",
  gap,
  inSight,
  className,
  children,
}: UnfoldingProps) {
  const folding = useFoldingValue(value, scope);
  if (folding.shown === null) {
    return null;
  }
  return (
    <Fold
      className={className}
      fold={folding.fold}
      onDone={folding.done}
      gap={gap}
      inSight={inSight}
    >
      {children(folding.shown)}
    </Fold>
  );
}
