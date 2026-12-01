import type { RefObject } from "react";
import { useEffect, useState } from "react";

/** How long a Copy button shows that it has copied before it offers to copy again. */
const COPIED_MILLIS = 1600;

export type CopyState = "ready" | "copied" | "refused";

interface Copying {
  readonly state: CopyState;
  readonly copy: () => Promise<void>;
  /** What a status line says of it, empty while there is nothing to say. */
  readonly said: string;
}

/** Selects everything inside an element, as a drag across it would. */
function selectContents(element: HTMLElement | null): void {
  const selection = window.getSelection();
  if (element === null || selection === null) {
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * Puts some words on the clipboard and says how that went: copied, for a
 * moment, and then ready to copy again. Where the browser keeps the clipboard
 * from the page, the words where they are shown on the page are selected
 * instead, for the keyboard to copy, and the status says so.
 *
 * One way of copying for the AI row under the form and the code boxes in the
 * dialog's steps, so the two copy alike and say it alike. The AI row shows
 * its words only once the clipboard is refused, so they are selected once
 * that has been drawn, and not only at the moment of refusal, when they are
 * not on the page yet.
 */
export function useCopy(
  text: string,
  shown: RefObject<HTMLElement | null>,
  what: string,
): Copying {
  const [state, setState] = useState<CopyState>("ready");

  useEffect(() => {
    if (state !== "copied") {
      return;
    }
    const timer = setTimeout(() => {
      setState("ready");
    }, COPIED_MILLIS);
    return () => {
      clearTimeout(timer);
    };
  }, [state]);

  useEffect(() => {
    if (state === "refused") {
      selectContents(shown.current);
    }
  }, [state, shown]);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      // Selected here as well for a second refusal in a row, which leaves
      // the state as it was and so draws nothing to select after.
      selectContents(shown.current);
      setState("refused");
    }
  };

  const said =
    state === "copied"
      ? `Copied ${what}.`
      : state === "refused"
        ? "Could not reach the clipboard. The text is selected, copy it from there."
        : "";

  return { state, copy, said };
}
