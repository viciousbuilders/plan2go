import type { KeyboardEvent } from "react";

/** What the keys can reach, before what keeps them out is checked. */
const REACHABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]';

/**
 * Keeps Tab inside a dialog that stands over the whole page: past its last
 * stop Tab comes round to its first, and Shift and Tab past its first to its
 * last. Let out, the keys went on into the page behind the dimming, where
 * nothing they reached could be seen and Escape no longer reached the dialog
 * still standing over it.
 *
 * Called from the dialog's own keydown, so only a Tab pressed inside it is
 * turned round. Its stops are worked out as the key is pressed, so a part
 * of it that is shut, out of sight or out of reach for the moment is passed
 * over, as the browser itself passes over it.
 */
export function keepTabInside(event: KeyboardEvent<HTMLElement>): void {
  if (event.key !== "Tab") {
    return;
  }
  const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(REACHABLE)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      element.closest("[inert]") === null &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden",
  );
  const first = stops[0];
  const last = stops[stops.length - 1];
  const at = document.activeElement;
  if (first === undefined || last === undefined || at === null) {
    return;
  }
  // At an end, or on something of the dialog's own that is not a stop and
  // stands before the first or after the last, its frame or its edge.
  const atStart =
    at === first || (first.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
  const atEnd =
    at === last || (last.compareDocumentPosition(at) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  if (event.shiftKey && atStart) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && atEnd) {
    event.preventDefault();
    first.focus();
  }
}
