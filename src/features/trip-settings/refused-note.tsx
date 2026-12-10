"use client";

import { FINGER_ROOM } from "@/ui/finger-room";
import { CloseIcon } from "@/ui/icons";

/** A change that was on the screen and had to be taken back. */
export interface RefusedChange {
  /** What did not happen, naming what it was about: "Taronga Zoo is not on Day 1". */
  readonly title: string;
  /** Why, and then what to do. */
  readonly words: string;
}

interface RefusedNoteProps {
  /** The last one with nowhere else to be said, or null for none. */
  readonly refused: RefusedChange | null;
  readonly onClose: () => void;
}

/**
 * That the last change was not written down after all, in the corner where
 * Saved is said.
 *
 * A refusal is said under the control that was refused wherever that can be
 * seen. A change shown before it is saved can be refused a second or two after
 * it was asked for, though, with the place's sheet slid away or the search put
 * away since, and then this is the only thing left to say why a place that was
 * on the day has gone from it. So it names the place, it stands over whatever
 * the page is showing by then, a phone's map and a sheet included, and it
 * stays until it is closed or the next change is made.
 *
 * At once rather than unfolding, since it hangs over the page and moves nothing
 * in it. On a desk it is as wide as the day's cards, which is the panel less its
 * hairline and the 14px at either side, and on a phone as wide as the page less
 * its margins, over the bar of views.
 */
export function RefusedNote({ refused, onClose }: RefusedNoteProps) {
  if (refused === null) {
    return null;
  }
  return (
    <div
      role="alert"
      className="fixed z-[60] flex items-start gap-2 rounded-chip bg-terracotta-200 py-[9px] pr-2 pl-[14px] text-meta text-terracotta-900 shadow-md print:hidden max-lg:inset-x-5 max-lg:bottom-[calc(max(20px,env(safe-area-inset-bottom))+66px)] max-lg:mx-auto max-lg:max-w-[600px] lg:right-[14px] lg:bottom-4 lg:w-[calc(var(--pane,clamp(460px,38%,600px))-29px)]"
    >
      <div className="min-w-0 flex-1 py-[3px] break-words">
        <p className="font-semibold">{refused.title}</p>
        <p>{refused.words}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        title="Close"
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-pill text-terracotta-700 hover:bg-terracotta-300 hover:text-terracotta-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${FINGER_ROOM}`}
      >
        <CloseIcon size={14} strokeWidth={2.75} />
      </button>
    </div>
  );
}
