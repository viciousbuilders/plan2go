import type { RefObject } from "react";
import { useEffect, useState } from "react";

/** What a picture on the sheet is found by: its position, counted from zero. */
const PICTURE = "[data-photo]";

/**
 * Which of the sheet's pictures have been in sight since it was laid out, by
 * position, or null until the first look has been taken.
 *
 * Every picture is paid for each time it is fetched, since none is kept, and a
 * place has up to ten where a phone shows the first and perhaps three of the
 * strip. So a picture is fetched when it is first in sight and not before: on
 * the sheet as it opens, then each along the strip as it is scrolled to.
 *
 * In sight of the sheet rather than of the window. The sheet slides in from
 * outside it, and what it shows is settled before it has arrived.
 */
export function usePicturesInSight(
  sheet: RefObject<HTMLElement | null>,
  laidOut: boolean,
): ReadonlySet<number> | null {
  const [seen, setSeen] = useState<ReadonlySet<number> | null>(null);

  useEffect(() => {
    const root = sheet.current;
    if (!laidOut || root === null) {
      return;
    }
    const watcher = new IntersectionObserver(
      (looks) => {
        const came = looks.flatMap(({ isIntersecting, target }) =>
          isIntersecting && target instanceof HTMLElement ? [Number(target.dataset.photo)] : [],
        );
        // The first look counts even when nothing is in it: then there is
        // nothing to wait for.
        setSeen((before) =>
          before !== null && came.every((at) => before.has(at))
            ? before
            : new Set([...(before ?? []), ...came]),
        );
      },
      { root },
    );
    for (const picture of root.querySelectorAll(PICTURE)) {
      watcher.observe(picture);
    }
    return () => {
      watcher.disconnect();
    };
  }, [sheet, laidOut]);

  return seen;
}
