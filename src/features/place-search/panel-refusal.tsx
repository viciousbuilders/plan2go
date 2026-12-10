"use client";

import { useLayoutEffect, useRef } from "react";
import { Notice } from "@/ui/notice";

/** A change from a row that did not happen. */
export interface Refusal {
  /** What happened, and then what to do. */
  readonly words: string;
  /** The place on the row that was pressed, by provider identifier. */
  readonly placeId: string;
}

interface PanelRefusalProps {
  readonly words: string;
  /** The row that was pressed, by its id in the page, or null once it has left the list. */
  readonly rowId: string | null;
}

/**
 * Why the last change from one of a panel's rows did not happen, at the foot
 * of the panel. Not at the end of its list, which scrolls, so that a full list
 * kept it out of sight.
 *
 * Where the window has the room the panel grows down to hold it and no row
 * moves. Where it has not, the list gives up the room (see place-search.css),
 * and what stood there may be the row just pressed, gone as it was about to
 * be pressed again. So the list is scrolled until that row stands over the
 * message. A row the reader has since scrolled away from is left where it is.
 */
export function PanelRefusal({ words, rowId }: PanelRefusalProps) {
  const box = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const row = rowId === null ? null : document.getElementById(rowId);
    const list = row?.closest(".search-list") ?? null;
    const panel = box.current?.parentElement ?? null;
    if (row === null || list === null || panel === null) {
      return;
    }
    const rowEnds = row.getBoundingClientRect().bottom;
    const listEnds = list.getBoundingClientRect().bottom;
    if (rowEnds > listEnds && rowEnds <= panel.getBoundingClientRect().bottom) {
      list.scrollTop += Math.ceil(rowEnds - listEnds);
    }
  }, [words, rowId]);

  return (
    <div ref={box} className="mx-[7px] mt-1 mb-[7px] shrink-0">
      <Notice role="alert" size="meta">
        {words}
      </Notice>
    </div>
  );
}
