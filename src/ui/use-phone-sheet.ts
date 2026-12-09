import type { AnimationEvent } from "react";
import { useState } from "react";
import { windowIsDesk } from "./use-drop-panel";
import "./phone-sheet.css";

/**
 * Whether a sheet up from the foot of the window slides as it comes and goes:
 * on a window narrower than a desk's, as phone-sheet.css has its coming up.
 * Asked at the moment a sheet is put away; a desk's panel lifts away instead.
 */
export function phoneSheetsSlide(): boolean {
  return !windowIsDesk();
}

/**
 * Put away, up, on its way back down the window, or, on a desk, lifting away
 * under the button that opened it.
 */
type Shown = "closed" | "open" | "closing" | "lifting";

interface PhoneSheet {
  /** Drawn: up, or on its way back down. */
  readonly drawn: boolean;
  /**
   * Up and staying up: what the button that brings it up says it is, and the
   * one time anything on the sheet answers a finger or the keyboard.
   */
  readonly up: boolean;
  /** Brings it up, or back up if it was on its way down. */
  readonly open: () => void;
  /**
   * Sends it back down the window, and takes it down once it is out of it. A
   * sheet already on its way, or already gone, is left as it is, so whatever
   * holds this from an older render, the end of a save, can ask again.
   */
  readonly close: () => void;
  /** On the sheet: which way it is moving. */
  readonly sheetClass: string;
  /** On the sheet: the end of its going, which takes it down. */
  readonly onSheetAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
  /** On the page dimmed under the sheet, which comes and goes with it. */
  readonly dimClass: string;
}

/**
 * A panel a phone draws as a sheet up from the foot of the window, which
 * comes up from under the window's foot and goes back down under it (see
 * phone-sheet.css). Put away, it is drawn on as it was until it is out of the
 * window, nothing on it answering, and then taken down; `onGone` is told
 * then, for whatever the sheet held to be set back for its next opening.
 *
 * On a desk the same panel may be a menu under its button, which drops open
 * from under the button and lifts back away as it is put away, as every
 * panel under a control does there (see drop-panel.css), and is taken down
 * once it has gone. The width is asked at the moment it is put away.
 */
export function usePhoneSheet(onGone?: () => void): PhoneSheet {
  const [shown, setShown] = useState<Shown>("closed");

  const takeDown = (): void => {
    setShown("closed");
    onGone?.();
  };

  return {
    drawn: shown !== "closed",
    up: shown === "open",
    open: () => {
      setShown("open");
    },
    close: () => {
      const going: Shown = phoneSheetsSlide() ? "closing" : "lifting";
      setShown((now) => (now === "open" ? going : now));
    },
    sheetClass:
      shown === "closing"
        ? "phone-sheet-leaving"
        : shown === "lifting"
          ? "drop-panel-leaving"
          : "phone-sheet-arriving",
    onSheetAnimationEnd: (event) => {
      // Only its own going, the last of it to end, not something moving
      // inside it: a desk's panel fades out ahead of lifting away.
      if (
        event.target === event.currentTarget &&
        ((shown === "closing" && event.animationName === "phone-sheet-out") ||
          (shown === "lifting" && event.animationName === "drop-panel-lift-out"))
      ) {
        takeDown();
      }
    },
    dimClass: shown === "closing" ? "phone-dim-leaving" : "phone-dim-arriving",
  };
}
