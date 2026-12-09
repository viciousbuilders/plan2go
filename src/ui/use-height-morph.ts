import type { RefObject } from "react";
import { useLayoutEffect, useRef } from "react";

/**
 * A box that changes from one thing to another in its place, a line offering
 * a field to the field itself, say, and grows or shrinks from the height it
 * was to the height it is over 200ms easing out, the time a fold takes (see
 * Fold), rather than in one frame, moving whatever is under it as it goes.
 * Cut to itself while it moves, and cut rather than scrolled, so a field
 * taking the focus in it cannot be scrolled out of place.
 *
 * `shape` says which thing the box holds. Only a change to it moves the box:
 * the box drawn for the first time, or growing as a field is typed into, is
 * drawn at its height at once. A reader who has asked for less motion is
 * shown every change at once. The ref given back goes on the box.
 */
export function useHeightMorph<T extends HTMLElement>(shape: unknown): RefObject<T | null> {
  const box = useRef<T | null>(null);
  const last = useRef<{ readonly shape: unknown; readonly height: number } | null>(null);

  useLayoutEffect(() => {
    const element = box.current;
    if (element === null) {
      last.current = null;
      return;
    }
    const height = element.offsetHeight;
    const before = last.current;
    last.current = { shape, height };
    if (
      before === null ||
      Object.is(before.shape, shape) ||
      before.height === height ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    element.style.overflow = "clip";
    const motion = element.animate(
      [{ height: `${String(before.height)}px` }, { height: `${String(height)}px` }],
      { duration: 200, easing: "ease-out" },
    );
    const still = (): void => {
      element.style.overflow = "";
    };
    motion.onfinish = still;
    motion.oncancel = still;
  });

  return box;
}
