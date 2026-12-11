import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { z } from "zod";
import { nextAskIn, QUIET_EVERY_MS } from "./watch-pace";

/** What the server says of a trip: how many times it has been changed. */
const answerSchema = z.object({ revision: z.number().int().min(0) });

/**
 * The longest a page drawn again is waited for before it is asked for once
 * more, in case the asking was lost on the way. Well past the slowest page.
 */
const LONGEST_DRAW_MS = 10_000;

/** Never asked again sooner than this, however many signs of somebody come in a row. */
const SOONEST_AGAIN_MS = 1000;

/** How long to wait when the server says how long, in seconds, or a quiet while when it does not. */
function waitFor(response: Response): number {
  const seconds = Number(response.headers.get("Retry-After"));
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : QUIET_EVERY_MS;
}

interface TripWatch {
  readonly slug: string;
  /** How many times the trip had been changed when the page on show was drawn. */
  readonly revision: number;
  /**
   * Whether the page may be drawn again now: nothing of its own on the way,
   * and no stop in the air (see SavesState.settled). A reader's always is.
   */
  readonly settled: boolean;
  /** Whether the connection is down, when asking would only fail. */
  readonly offline: boolean;
  /** Told once a page drawn again for a change made somewhere else is on the screen. */
  readonly onCaughtUp: () => void;
}

/**
 * Keeps a page left open on a trip up to date with changes made to it
 * somewhere else: by someone else holding the link, in another window, or by
 * an assistant working on it. Every few seconds while somebody is at the page,
 * and more slowly once nobody has been for a while (see nextAskIn), it asks
 * how many times the trip has been changed, which costs one number; and when
 * that is more than the page holds, the page is drawn again, whole, with
 * whatever is still being saved from here laid over it as before.
 *
 * Never while anything of this page's own is on its way, since a page drawn
 * again then could come between a change and its answer; and never while a
 * stop is being carried, which would move the day under the finger. It
 * catches up as soon as they are done.
 *
 * Nothing is asked while the page is out of sight or the connection is down.
 * Coming back into sight, or back online, asks at once.
 */
export function useTripWatch({ slug, revision, settled, offline, onCaughtUp }: TripWatch): void {
  const router = useRouter();
  /** The most changes the server has said the trip has had, which the page may be behind. */
  const known = useRef(revision);
  /** The count a page is being drawn again for, until it is on the screen. */
  const drawingFor = useRef<number | null>(null);
  const drawWait = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Draws the page again when the server has a change it does not hold, and nothing here is in the way. */
  const catchUp = useEffectEvent((): void => {
    if (known.current <= revision || !settled || drawingFor.current !== null) {
      return;
    }
    const target = known.current;
    drawingFor.current = target;
    if (drawWait.current !== null) {
      clearTimeout(drawWait.current);
    }
    // Lost on the way, it is asked for again at the next turn.
    drawWait.current = setTimeout(() => {
      drawWait.current = null;
      if (drawingFor.current === target) {
        drawingFor.current = null;
      }
    }, LONGEST_DRAW_MS);
    router.refresh();
  });

  const isOffline = useEffectEvent((): boolean => offline);
  const caughtUp = useEffectEvent((): void => {
    onCaughtUp();
  });
  /** A trip that has gone: drawn again, the page says there is no trip here. */
  const gone = useEffectEvent((): void => {
    router.refresh();
  });

  // Each page that comes, drawn again for a change made somewhere else or
  // for one made here.
  useEffect(() => {
    known.current = Math.max(known.current, revision);
    if (drawingFor.current !== null && revision >= drawingFor.current) {
      drawingFor.current = null;
      if (drawWait.current !== null) {
        clearTimeout(drawWait.current);
        drawWait.current = null;
      }
      caughtUp();
    }
  }, [revision]);

  // Once what was on its way from here has landed, whatever came in meanwhile.
  useEffect(() => {
    if (settled) {
      catchUp();
    }
  }, [settled]);

  // Back online, asked at once rather than at the next turn.
  const wakeUp = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!offline) {
      wakeUp.current?.();
    }
  }, [offline]);

  useEffect(() => {
    let stopped = false;
    let asking = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastSign = Date.now();
    let lastAsked = 0;

    const askIn = (ms: number | null): void => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      timer =
        ms === null || stopped
          ? null
          : setTimeout(() => {
              timer = null;
              void ask();
            }, ms);
    };

    const ask = async (): Promise<void> => {
      // Out of sight or offline, the page waits for a sign rather than asking.
      if (stopped || asking || document.visibilityState !== "visible" || isOffline()) {
        return;
      }
      asking = true;
      lastAsked = Date.now();
      try {
        const response = await fetch(`/api/trip-revision?slug=${encodeURIComponent(slug)}`, {
          cache: "no-store",
        });
        if (stopped) {
          return;
        }
        if (response.status === 404) {
          stopped = true;
          gone();
          return;
        }
        if (!response.ok) {
          askIn(waitFor(response));
          return;
        }
        const answer = answerSchema.safeParse(await response.json());
        if (answer.success && answer.data.revision > known.current) {
          known.current = answer.data.revision;
          lastSign = Date.now();
          catchUp();
        }
        askIn(nextAskIn(Date.now() - lastSign));
      } catch {
        // The connection went on the way, or the server did not answer:
        // asked again after a quiet while, unless a sign comes first.
        askIn(QUIET_EVERY_MS);
      } finally {
        asking = false;
      }
    };

    /** Somebody is here: the trip is busy again, and one asleep is asked about at once. */
    const sign = (): void => {
      lastSign = Date.now();
      if (timer === null && !asking) {
        void ask();
      }
    };

    /** The page back in sight, or the window back in use: asked at once, since anything may have changed. */
    const back = (): void => {
      lastSign = Date.now();
      if (!asking && Date.now() - lastAsked >= SOONEST_AGAIN_MS) {
        askIn(0);
      }
    };

    const seen = (): void => {
      if (document.visibilityState === "visible") {
        back();
      }
    };

    wakeUp.current = back;
    const signs = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    signs.forEach((name) => {
      window.addEventListener(name, sign, { passive: true });
    });
    window.addEventListener("focus", back);
    window.addEventListener("online", back);
    document.addEventListener("visibilitychange", seen);
    askIn(nextAskIn(0));

    return () => {
      stopped = true;
      wakeUp.current = null;
      if (timer !== null) {
        clearTimeout(timer);
      }
      if (drawWait.current !== null) {
        clearTimeout(drawWait.current);
        drawWait.current = null;
      }
      signs.forEach((name) => {
        window.removeEventListener(name, sign);
      });
      window.removeEventListener("focus", back);
      window.removeEventListener("online", back);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [slug]);
}
