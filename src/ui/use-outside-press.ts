import type { RefObject } from "react";
import { useEffect, useRef } from "react";

/** How many panels that close on a press outside them are open now. */
let openPanels = 0;

/**
 * Closes a panel when anything outside it is pressed, or when the focus goes
 * outside it: a menu, a picker, the results under a search field. `container`
 * is everything that counts as inside it, the button that opened the panel as
 * well as the panel, so a press on that button is left to the button, and the
 * keys can go between the two.
 *
 * The press is the mouse going down, not the click it ends in, so the panel
 * is already going as whatever was pressed starts to answer. A finger is heard
 * the same way, through the mouse's events the browser sends after a tap, so
 * a finger that goes on to scroll something presses nothing and leaves the
 * panel open. Over anything marked `data-own-touch`, which takes a finger for
 * its own dragging and zooming, the map, the browser sends a tap no mouse's
 * events at all, so a finger there is heard as it goes down instead, and
 * closes the panel whether it taps or drags. The focus going
 * out is Tab or Shift and Tab past either end of the panel, or anything else
 * that moves the focus on: the reader has moved on, as a press elsewhere
 * says, and a panel left up stood over whatever the keys came to next, the
 * front page's cities over its dates. Handed the newest `onOutside` each
 * render, since closing often writes down whatever was chosen in the panel,
 * and that changes as the reader chooses. It is told what closed the panel, for
 * one whose closing moves the page, which lets a press finish first (see
 * afterPress).
 *
 * Closed once for each time it opens. A press outside moves the focus too,
 * and both come before the panel has gone, so closing on each would have
 * written a choice down twice.
 *
 * A question over the whole page, a modal dialog, is never outside: one
 * asked from the panel, as the trip's menu asks before deleting the trip, is
 * put at the root of the document, outside the panel, and takes the focus as
 * it opens. Counted as outside, it closed the panel it was asked from and
 * went with it, before it could be answered. Answered or put away, the focus
 * comes back to the panel, or goes on from it, and that closes it.
 *
 * An open panel is counted as well, which is how something else that answers
 * a press can tell the press was the panel's: pressing beside an open menu is
 * how a menu is put away, and a press that did that and then closed a second
 * thing too closed something the reader was still using.
 */
export function useOutsidePress(
  container: RefObject<HTMLElement | null>,
  open: boolean,
  onOutside: (by: Event) => void,
): void {
  const latest = useRef(onOutside);
  useEffect(() => {
    latest.current = onOutside;
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    openPanels += 1;
    let closed = false;
    const leave = (event: Event): void => {
      const target = event.target;
      const inside =
        target instanceof Node &&
        (container.current?.contains(target) === true ||
          (target instanceof Element && target.closest('[aria-modal="true"]') !== null));
      if (closed || inside) {
        return;
      }
      closed = true;
      latest.current(event);
    };
    const touched = (event: PointerEvent): void => {
      if (
        event.pointerType !== "mouse" &&
        event.target instanceof Element &&
        event.target.closest("[data-own-touch]") !== null
      ) {
        leave(event);
      }
    };
    document.addEventListener("mousedown", leave);
    document.addEventListener("pointerdown", touched);
    document.addEventListener("focusin", leave);
    return () => {
      openPanels -= 1;
      document.removeEventListener("mousedown", leave);
      document.removeEventListener("pointerdown", touched);
      document.removeEventListener("focusin", leave);
    };
  }, [open, container]);
}

/**
 * Whether a panel that closes on a press outside it is open. Asked as a press
 * begins, before the mouse has gone down, since by then the panel has heard
 * it and gone.
 */
export function outsidePressIsTaken(): boolean {
  return openPanels > 0;
}
