/**
 * A stop carried by a finger.
 *
 * The browser's own drag is how a pointer moves a stop, and most phones do not
 * have one: a finger on the grip did nothing at all. So on a touch screen the
 * grip carries the card itself, and this is the arithmetic of that: which card
 * the finger is over, and how fast what the day scrolls in should run on under
 * a finger held near its edge, so a stop can be carried further than the
 * window shows.
 *
 * Positions are measured when the card is picked up, in the scrolling box's own
 * terms: the distance down its content rather than down the window, so a
 * measure taken before a scroll still holds after it. Only the card moves while
 * it is carried, unless the day is drawn again under it, as the times of the
 * last stop moved arrive, and then they are measured again.
 */

/** Where one card is, top and bottom, down the content of what scrolls. */
export interface CardSpan {
  readonly index: number;
  readonly top: number;
  readonly bottom: number;
}

/** How far a finger goes before a press on the grip becomes a carry. */
export const CARRY_SLOP = 6;

/** How near an edge a finger has to be before the day runs on under it. */
const EDGE = 56;

/** The most the day runs on in one frame, with the finger at the very edge. */
const FASTEST = 14;

/**
 * The card a finger this far down is over. Between two cards, which is where a
 * leg is, it stays on the one it was last over, so the target does not flicker
 * as the finger crosses the gap; above the first card it is the first, and
 * below the last it is the last, so a stop can be carried to either end
 * without landing exactly on the end card.
 */
export function cardUnder(y: number, cards: readonly CardSpan[], last: number): number {
  const first = cards[0];
  const final = cards[cards.length - 1];
  if (first === undefined || final === undefined) {
    return last;
  }
  if (y < first.top) {
    return first.index;
  }
  if (y > final.bottom) {
    return final.index;
  }
  return cards.find((card) => y >= card.top && y <= card.bottom)?.index ?? last;
}

/**
 * How far to scroll this frame with the finger at a point between two edges
 * of what can be seen: the top and the foot of the day, or the left and the
 * right of the strip of days, under a day carried along it. Nothing in the
 * middle, and faster the nearer an edge, back towards the first and on
 * towards the second. Whole pixels, since a scroll position is one.
 */
export function edgeScroll(at: number, near: number, far: number): number {
  if (at < near + EDGE) {
    return -Math.round(FASTEST * Math.min(1, (near + EDGE - at) / EDGE));
  }
  if (at > far - EDGE) {
    return Math.round(FASTEST * Math.min(1, (at - (far - EDGE)) / EDGE));
  }
  return 0;
}

/**
 * What the day scrolls in: its own box, where the list scrolls under the
 * trip's name, and the window when nothing does. A box counts only while it
 * actually has more in it than it shows.
 */
export function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node !== null && node !== document.body; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) {
      return node;
    }
  }
  return null;
}

/** How far what the day scrolls in has been scrolled, null being the window. */
export function scrolledBy(scroller: HTMLElement | null): number {
  return scroller === null ? window.scrollY : scroller.scrollTop;
}

/** Scrolls what the day is in on by so many pixels, null being the window. */
export function scrollOn(scroller: HTMLElement | null, by: number): void {
  if (scroller === null) {
    window.scrollBy(0, by);
  } else {
    scroller.scrollTop += by;
  }
}

/**
 * The part of the window the day can be seen in, top and bottom: the box it
 * scrolls in, or the whole window when the day is short enough not to.
 */
export function visibleBand(scroller: HTMLElement | null): { readonly top: number; readonly bottom: number } {
  if (scroller !== null) {
    const box = scroller.getBoundingClientRect();
    return { top: box.top, bottom: box.bottom };
  }
  return { top: 0, bottom: window.innerHeight };
}

/**
 * Where a day in the strip is in the window, left to right and top to bottom,
 * for a stop carried off its own day onto another. Measured in the window
 * rather than down what scrolls, since the strip stays put while the day
 * scrolls under it.
 */
export interface DaySpan {
  readonly index: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * The day in the strip a finger at x and y is over, or null when it is over
 * none: there is no nearest day to fall back on, as there is a nearest card,
 * since letting go anywhere off the strip is letting go on the day itself.
 */
export function dayUnder(x: number, y: number, days: readonly DaySpan[]): number | null {
  return (
    days.find((day) => x >= day.left && x <= day.right && y >= day.top && y <= day.bottom)
      ?.index ?? null
  );
}

/**
 * The days in the strip that take a carried stop, which are the ones marked
 * with their place in the trip, measured where they are now. Only what can be
 * seen of each counts: the strip scrolls sideways, and a day scrolled out of
 * it is under whatever is beside it rather than under the finger.
 */
export function daySpans(): readonly DaySpan[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-day-drop]")).flatMap(
    (element) => {
      const box = element.getBoundingClientRect();
      const strip = element.closest(".day-tabs")?.getBoundingClientRect() ?? box;
      const left = Math.max(box.left, strip.left);
      const right = Math.min(box.right, strip.right);
      const index = Number(element.dataset.dayDrop);
      return left < right && Number.isInteger(index)
        ? [{ index, left, right, top: box.top, bottom: box.bottom }]
        : [];
    },
  );
}

/**
 * Every card on the day, measured down the content of what it scrolls in. The
 * cards are the elements marked with their place in the day, in the list
 * marked as the day's stops that the one being picked up is in, less a card
 * on its way off the day, which is no longer anywhere a stop can go.
 */
export function spansBeside(card: HTMLElement, scroller: HTMLElement | null): readonly CardSpan[] {
  const list = card.closest<HTMLElement>("[data-stop-list]");
  if (list === null) {
    return [];
  }
  const scrolled = scrolledBy(scroller);
  return Array.from(list.querySelectorAll<HTMLElement>("[data-stop-index]"))
    .filter((element) => element.closest("[inert]") === null)
    .map((element) => {
      const box = element.getBoundingClientRect();
      return {
        index: Number(element.dataset.stopIndex),
        top: box.top + scrolled,
        bottom: box.bottom + scrolled,
      };
    });
}
