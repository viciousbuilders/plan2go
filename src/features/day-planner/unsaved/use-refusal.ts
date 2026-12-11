import type { RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import type { DayId } from "@/core/model/day";
import type { StopId } from "@/core/model/stop";
import type { Answer } from "../day-actions";

/**
 * Whether words said on something would be read now: it is on the page, and
 * the middle of what is in the window is under nothing else, a sheet opened
 * since or another of a phone's views.
 */
export function inPlainSight(element: Element | null): boolean {
  if (element === null) {
    return false;
  }
  const { left, right, top, bottom } = element.getBoundingClientRect();
  const over = document.elementFromPoint(
    (Math.max(left, 0) + Math.min(right, window.innerWidth)) / 2,
    (Math.max(top, 0) + Math.min(bottom, window.innerHeight)) / 2,
  );
  return over !== null && element.contains(over);
}

interface Refusal {
  /** Why the last change asked for here was turned away, or null. */
  readonly words: string | null;
  /** As another is asked for: lets go of what was said of the last, and gives what this one is answered with. */
  readonly asked: () => Answer;
  /** Lets go of what was said, as whatever it was about is taken up again. */
  readonly clear: () => void;
}

/**
 * What is said where a change is asked for, on whatever `on` is, once the
 * change has been turned away. Left to the planner to say when that has gone
 * from the page by then, or is under something.
 */
export function useRefusal(on: RefObject<Element | null>): Refusal {
  const [words, setWords] = useState<string | null>(null);
  const answer: Answer = (error) => {
    if (error !== null && !inPlainSight(on.current)) {
      return false;
    }
    setWords(error);
    return true;
  };
  return {
    words,
    asked: () => {
      setWords(null);
      return answer;
    },
    clear: () => {
      setWords(null);
    },
  };
}

/** A stop moved along its day that went back to where it was, and why. */
interface MoveRefused {
  readonly stopId: StopId;
  readonly words: string;
}

/**
 * What is said once the answer to a move is in: its refusal on its own stop, or
 * with it gone through nothing about that stop, and whatever was already said
 * of any other. Stops are moved one after another without waiting, so the
 * answer to one can come after another has been sent back.
 */
function saidOfMoves(
  said: MoveRefused | null,
  stopId: StopId,
  error: string | null,
): MoveRefused | null {
  if (error !== null) {
    return { stopId, words: error };
  }
  return said?.stopId === stopId ? null : said;
}

interface MoveRefusal {
  /** The last stop sent back and why, for its own card to say, or null. */
  readonly refused: MoveRefused | null;
  /** The same as a change of any other kind is asked for with, for a move of this stop. */
  readonly asked: (stopId: StopId) => Answer;
}

/**
 * The same for stops moved along a day, whose refusals are said on their own
 * cards. `on` is the day's list, whichever day it is drawing: a stop sent back
 * on a day that is no longer open has no card to say anything on.
 */
export function useMoveRefusal(dayId: DayId, on: RefObject<Element | null>): MoveRefusal {
  const [refused, setRefused] = useState<MoveRefused | null>(null);
  const openDay = useRef(dayId);
  useEffect(() => {
    openDay.current = dayId;
  });
  return {
    refused,
    asked: (stopId) => {
      setRefused(null);
      return (error) => {
        if (error !== null && (openDay.current !== dayId || !inPlainSight(on.current))) {
          return false;
        }
        setRefused((said) => saidOfMoves(said, stopId, error));
        return true;
      };
    },
  };
}
