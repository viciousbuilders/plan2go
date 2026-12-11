"use client";

import { useEffect, useState } from "react";
import { CheckIcon } from "@/ui/icons";

/** Long enough to catch, short enough not to become part of the furniture. */
const SHOWN_MS = 2200;

/**
 * What the connection being down comes to on this page: changes made on it
 * waiting to go, a page that could make some and has none waiting, or one
 * that only reads the trip.
 */
export type Offline = "waiting" | "ready" | "reading";

/** Said on the pill, short enough for the narrowest phone's corner. */
const OFFLINE_WORDS: Readonly<Record<Offline, string>> = {
  waiting: "No connection · saving once it is back",
  ready: "No connection",
  reading: "No connection",
};

/** Said to a screen reader, which has no corner to glance at, in full. */
const OFFLINE_SAID: Readonly<Record<Offline, string>> = {
  waiting:
    "No connection. Your changes are kept on this page and saved once the connection is back.",
  ready: "No connection. Changes you make are kept on this page and saved once it is back.",
  reading: "No connection. Changes made to the trip elsewhere show once it is back.",
};

interface SavedNoteProps {
  /**
   * How many changes have landed, or zero before any has. A count rather
   * than a flag, because two saves in a row have to be two showings: a flag
   * already true says nothing the second time.
   */
  readonly at: number;
  /** What the connection being down comes to here, or null while it is up. */
  readonly offline: Offline | null;
  /**
   * How many times the page has been drawn again for a change made somewhere
   * else, which a screen reader is told of, since it cannot see the day change.
   */
  readonly caughtUp: number;
}

/**
 * That the last change was written down, said once and then let go.
 *
 * Everything in this product saves itself, so there is no button whose
 * absence has to be explained, and the only thing left to say is that it
 * worked. It is said in the corner and taken back a moment later, because a
 * notice that stays is a notice about the panel rather than about what was
 * just done to it.
 *
 * The one thing said there that stays is that the connection is down, for as
 * long as it is: changes go on being shown as they are made, and the pill says
 * they are waiting for the connection rather than lost, until Saved takes its
 * place once it is back.
 */
export function SavedNote({ at, offline, caughtUp }: SavedNoteProps) {
  const [hidden, setHidden] = useState(0);
  const [heard, setHeard] = useState(0);

  useEffect(() => {
    if (caughtUp === 0 || caughtUp === heard) {
      return;
    }
    const timer = setTimeout(() => {
      setHeard(caughtUp);
    }, SHOWN_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [caughtUp, heard]);

  useEffect(() => {
    if (at === 0 || at === hidden) {
      return;
    }
    const timer = setTimeout(() => {
      setHidden(at);
    }, SHOWN_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [at, hidden]);

  const showing = at !== 0 && at !== hidden && offline === null;
  /**
   * The words the connection pill last had, kept while it fades once the
   * connection is back, so it fades out saying what it said. Adjusted while
   * rendering, as the trip's own values are elsewhere, rather than in an
   * effect that would paint the empty pill first.
   */
  const [lastOffline, setLastOffline] = useState<Offline>("ready");
  if (offline !== null && offline !== lastOffline) {
    setLastOffline(offline);
  }

  /*
   * Fixed to the window on a phone, where the panel is the whole page: in the
   * panel's corner there, it was under the last stop of the day and seen only
   * by whoever had scrolled to it. In the window's bottom right corner, on the
   * page's 20px at its right, so it ends where the day's cards and the trip's
   * menu end, and twelve clear over the bar of views floating at the foot of
   * the window: on a phone's width the corner under that is the end of the
   * bar itself.
   */
  const corner =
    "pointer-events-none fixed z-20 flex items-center gap-[4px] rounded-pill px-[10px] py-[4px] text-label font-semibold text-paper shadow-sm transition-opacity max-lg:right-[max(20px,env(safe-area-inset-right))] max-lg:bottom-[calc(max(20px,env(safe-area-inset-bottom))+66px)] lg:absolute lg:right-[14px] lg:bottom-4";

  return (
    <>
      {/* The word is always here, so the tick, the word and the pill under
          them fade as one thing. Rendered only while showing, it would vanish
          on the first frame of a fade the rest of the badge was still in the
          middle of. */}
      <p
        aria-hidden="true"
        className={`${corner} bg-sage-600 ${showing ? "opacity-100" : "opacity-0"}`}
      >
        <CheckIcon size={11} strokeWidth={3} />
        Saved
      </p>

      {/* On ink, as the bar of views is, since it is about the page and not
          about a change: neither a change saved, in sage, nor one taken back,
          in terracotta. As wide as its words, which fit the narrowest phone's
          corner on one line. */}
      <p
        aria-hidden="true"
        className={`${corner} max-w-[calc(100vw-40px)] bg-ink whitespace-nowrap ${
          offline === null ? "opacity-0" : "opacity-100"
        }`}
      >
        {OFFLINE_WORDS[offline ?? lastOffline]}
      </p>

      {/* Said rather than drawn. A live region that always reads "Saved" never
          changes and so is never announced, which is why this one empties. */}
      <p aria-live="polite" className="sr-only">
        {offline !== null ? OFFLINE_SAID[offline] : showing ? "Saved" : ""}
      </p>
      <p aria-live="polite" className="sr-only">
        {caughtUp !== 0 && caughtUp !== heard ? "Updated with changes made elsewhere." : ""}
      </p>
    </>
  );
}
