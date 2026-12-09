import type { AnimationEvent } from "react";
import { useState, useSyncExternalStore } from "react";
import "./drop-panel.css";

/** Tailwind's lg, from which the window is a desk's. */
const DESK = "(min-width: 1024px)";

function watchDesk(onChange: () => void): () => void {
  const desk = window.matchMedia(DESK);
  desk.addEventListener("change", onChange);
  return () => {
    desk.removeEventListener("change", onChange);
  };
}

/** Whether the window is a desk's: at least Tailwind's lg wide. */
export function windowIsDesk(): boolean {
  return window.matchMedia(DESK).matches;
}

/**
 * Whether the window is a desk's, kept up as it is widened or narrowed. Taken
 * as not on the server, which cannot know; nothing that reads it is open
 * there.
 */
export function useDeskWindow(): boolean {
  return useSyncExternalStore(watchDesk, windowIsDesk, () => false);
}

interface DropPanel {
  /** Drawn: open, or on its way back up under what opened it. */
  readonly drawn: boolean;
  /** Put away and lifting away, drawn as it was, nothing on it answering. */
  readonly leaving: boolean;
  /** On the panel: which way it is moving, or nothing where it does not move. */
  readonly className: string;
  /** On the panel: the end of its lifting away, which takes it down. */
  readonly onAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
}

/**
 * A panel under the control that opened it, which on a desk drops open from
 * under the control and lifts back away as it closes (see drop-panel.css).
 * Closed, it is drawn on as it was until it has lifted away, nothing on it
 * answering, and then taken down. Anywhere narrower than a desk it appears
 * and goes at once, as it always has there.
 *
 * `open` is whatever the panel's owner says, so every way it has of closing
 * the panel lifts it away alike.
 */
export function useDropPanel(open: boolean): DropPanel {
  const desk = useDeskWindow();
  const [drawn, setDrawn] = useState(open);
  // Adjusted during the render that carries the change, so nothing is ever
  // painted in the state it has just left.
  if (open && !drawn) {
    setDrawn(true);
  }
  if (!open && drawn && !desk) {
    setDrawn(false);
  }
  const leaving = drawn && !open;

  return {
    drawn: drawn || open,
    leaving,
    className: !desk ? "" : leaving ? "drop-panel-leaving" : "drop-panel-arriving",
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
