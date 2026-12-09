import type { AnimationEvent } from "react";
import { useState } from "react";
import "./drop-panel.css";

/** Tailwind's lg, from which the window is a desk's. */
const DESK = "(min-width: 1024px)";

/** Whether the window is a desk's: at least Tailwind's lg wide. */
export function windowIsDesk(): boolean {
  return window.matchMedia(DESK).matches;
}

interface DropPanel {
  /** Drawn: open, or on its way back up under what opened it. */
  readonly drawn: boolean;
  /** Put away and lifting away, drawn as it was, nothing on it answering. */
  readonly leaving: boolean;
  /** On the panel: which way it is moving. */
  readonly className: string;
  /** On the panel: the end of its lifting away, which takes it down. */
  readonly onAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
}

/**
 * A panel under the control that opened it, which drops open from under the
 * control and lifts back away as it closes (see drop-panel.css), on a desk
 * and on a phone alike. Closed, it is drawn on as it was until it has lifted
 * away, nothing on it answering, and then taken down.
 *
 * `open` is whatever the panel's owner says, so every way it has of closing
 * the panel lifts it away alike.
 */
export function useDropPanel(open: boolean): DropPanel {
  const [drawn, setDrawn] = useState(open);
  // Adjusted during the render that carries the change, so nothing is ever
  // painted in the state it has just left.
  if (open && !drawn) {
    setDrawn(true);
  }
  const leaving = drawn && !open;

  return {
    drawn: drawn || open,
    leaving,
    className: leaving ? "drop-panel-leaving" : "drop-panel-arriving",
    onAnimationEnd: (event) => {
      // Its own lifting away, the last of its going to end, not anything
      // moving inside it.
      if (
        leaving &&
        event.target === event.currentTarget &&
        event.animationName === "drop-panel-lift-out"
      ) {
        setDrawn(false);
      }
    },
  };
}
