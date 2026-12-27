"use client";

import type { ReactNode } from "react";
import type { HomeScreenSystem, HomeScreenWay } from "@/ui/home-screen";
import { MoreIcon, MoreUprightIcon, ShareIcon, SquarePlusIcon } from "@/ui/icons";
import { MENU_ITEM } from "@/ui/menu";
import { SheetRow } from "./sheet-row";
import { MenuPageRow, useMenuPages } from "./trip-menu";

/** A glyph in a line of the steps, the size of the words round it, drawn as the browser draws its button. */
const IN_LINE = "inline-block align-[-3px]";

/**
 * The steps, ten apart as the front page's are, and ten under the page's
 * name on a desk's panel, as Share's first line is; a phone's sheet keeps
 * its own room under the name.
 */
const LIST = "flex flex-col gap-2.5 lg:mt-[10px]";

/**
 * A name on the browser's own screen, set off so the reader can look for it
 * there, as the front page's steps set one.
 */
function OnScreen({ children }: { readonly children: ReactNode }) {
  return <b className="font-semibold">{children}</b>;
}

/**
 * Words kept on one line: a short name whole, or a long name's last word with
 * the glyph drawn beside it and the stop after it, so a glyph never starts a
 * line away from the name it goes with.
 */
function Together({ children }: { readonly children: ReactNode }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

/**
 * One step: its number in muted ink, right aligned in a narrow column so the
 * words of every step start on one line, then the words.
 */
function Step({ n, children }: { readonly n: number; readonly children: ReactNode }) {
  return (
    <li className="flex gap-2 text-body text-ink">
      <span className="w-4 flex-none text-right text-ink-muted tabular-nums">{n}.</span>
      <span className="min-w-0 flex-1 text-pretty">{children}</span>
    </li>
  );
}

/**
 * Where the browser's own menu is, and what to press in it. On an iPhone or
 * an iPad that is Safari's Share, which a press on a page cannot open, under
 * its ⋯ when the address is at the foot of the screen; the share list keeps
 * Add to Home Screen further down, or under Edit Actions when it has been
 * taken off the list. On Android it is the browser's own menu.
 */
function Steps({ system }: { readonly system: HomeScreenSystem }) {
  if (system === "ios") {
    return (
      <ol className={LIST}>
        <Step n={1}>
          Tap{" "}
          <Together>
            <OnScreen>Share</OnScreen> <ShareIcon size={16} className={IN_LINE} />,
          </Together>{" "}
          or{" "}
          <Together>
            <MoreIcon size={16} className={IN_LINE} />
            <span className="sr-only">More</span> and
          </Together>{" "}
          then <OnScreen>Share</OnScreen>.
        </Step>
        <Step n={2}>
          Scroll down and tap <OnScreen>Add to Home</OnScreen>{" "}
          <Together>
            <OnScreen>Screen</OnScreen> <SquarePlusIcon size={16} className={IN_LINE} />.
          </Together>{" "}
          If it is not there, it is under{" "}
          <Together>
            <OnScreen>Edit Actions</OnScreen>
          </Together>{" "}
          at the foot of the list.
        </Step>
        <Step n={3}>
          Tap <OnScreen>Add</OnScreen>.
        </Step>
      </ol>
    );
  }
  return (
    <ol className={LIST}>
      <Step n={1}>
        Open the browser&apos;s menu, the three{" "}
        <Together>
          dots <MoreUprightIcon size={16} className={IN_LINE} />
        </Together>{" "}
        in Chrome.
      </Step>
      <Step n={2}>
        Tap <OnScreen>Install app</OnScreen> or <OnScreen>Add to Home screen</OnScreen>.
      </Step>
      <Step n={3}>
        Tap <OnScreen>Install</OnScreen> or <OnScreen>Add</OnScreen>.
      </Step>
    </ol>
  );
}

/** The row as each menu draws it: a glyph and a word on a desk's panel, a card on a phone's sheet. */
function RowWords() {
  return (
    <>
      <SquarePlusIcon size={15} strokeWidth={2.75} className="shrink-0 max-lg:hidden" />
      <span className="max-lg:hidden">Add to Home Screen</span>
      <SheetRow
        icon={SquarePlusIcon}
        title="Add to Home Screen"
        detail="Open this trip from an icon"
        tint="lagoon"
      />
    </>
  );
}

interface AddToHomeScreenProps {
  /** How this browser puts a page on its Home Screen (see useHomeScreen). */
  readonly way: HomeScreenWay;
}

/**
 * The row in the trip's menu that puts the trip on the Home Screen, as an
 * icon that opens it like an app of its own at the link it was added from:
 * here the editing link, which is the only way back in to change the trip.
 *
 * Drawn only where there is a Home Screen to put it on and the trip is not
 * opened from one already. Where Chrome has offered to install the page, a
 * press calls up Chrome's own dialog, the menu put away first so the dialog
 * stands over the trip. Everywhere else only the browser's own menu adds a
 * page, so the row turns the menu into a page saying where that is.
 */
export function AddToHomeScreen({ way }: AddToHomeScreenProps) {
  const menu = useMenuPages();
  switch (way.kind) {
    case "none":
      return null;
    case "offer":
      return (
        <button
          type="button"
          onClick={() => {
            menu.close();
            way.install();
          }}
          className={MENU_ITEM}
        >
          <RowWords />
        </button>
      );
    case "steps":
      return (
        <MenuPageRow
          title="Add to Home Screen"
          content={<Steps system={way.system} />}
          className={MENU_ITEM}
        >
          <RowWords />
        </MenuPageRow>
      );
  }
}
