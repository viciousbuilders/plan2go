/** The longest anything waits for the button of a mouse to be let go, in case word of that never comes. */
const LONGEST_PRESS_MS = 1000;

/**
 * Does something once the press that `by` began is over and whatever was
 * pressed has answered it, or at once when nothing is being pressed.
 *
 * For what is closed by a press anywhere else, and moves the page as it closes.
 * The closing is heard as the button of the mouse goes down, and the page would
 * have moved by the time it came back up, a tenth of a second later: whatever
 * was being pressed went out from under the pointer, and the press was lost.
 *
 * A finger's press is over before the page hears of it, and waits for nothing
 * that can be seen. One that turns into a drag is over as the drag begins.
 */
export function afterPress(by: Event | undefined, act: () => void): void {
  if (by?.type !== "mousedown") {
    act();
    return;
  }
  const over = (): void => {
    clearTimeout(longest);
    window.removeEventListener("mouseup", over, true);
    window.removeEventListener("dragstart", over, true);
    // The click comes with the button coming up, straight after word of it.
    setTimeout(act, 0);
  };
  const longest = setTimeout(over, LONGEST_PRESS_MS);
  window.addEventListener("mouseup", over, true);
  window.addEventListener("dragstart", over, true);
}
