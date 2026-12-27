"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FINGER_ROOM } from "@/ui/finger-room";
import { ArrowLeftIcon, MoreIcon } from "@/ui/icons";
import { useOutsidePress } from "@/ui/use-outside-press";
import { phoneSheetsSlide, usePhoneSheet } from "@/ui/use-phone-sheet";
import type { MenuWay } from "./menu-slide";
import { canSlideMenu, slideMenu } from "./menu-slide";

/**
 * A phone's sheet turning to a page or back, while it slides (see TripMenu):
 * which way, the page going out when it is the page that goes, and how tall
 * what the sheet held was as it set off, for it to grow or shrink from.
 */
interface PhoneTurn {
  readonly way: MenuWay;
  /** The page going out, going back to the rows; null when the rows are what goes. */
  readonly leavingPage: MenuPage | null;
  readonly fromHeight: number;
}

/** The pages slide over the 250ms on the curve a day slides on, as a desk's do. */
const TURN_TIMING: KeyframeAnimationOptions = {
  duration: 250,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

/**
 * A page a row can turn the menu into: the menu's panel stays where it is
 * and shows this instead of its rows, under the page's name and a way back
 * to them. What is on the page is the row's own, rendered by the row's
 * component, so anything it remembers while open is remembered.
 */
export interface MenuPage {
  readonly title: string;
  readonly content: ReactNode;
  /**
   * Run once the rows are back, for the row that opened the page to take the
   * focus back to itself. Not run when the menu closes altogether.
   */
  readonly onBack: () => void;
}

interface MenuPages {
  readonly page: MenuPage | null;
  readonly open: (page: MenuPage) => void;
  readonly back: () => void;
  /**
   * Puts the whole menu away, for a page whose work is done, and hands the
   * focus back to the menu's button.
   */
  readonly close: () => void;
}

const MenuPagesContext = createContext<MenuPages | null>(null);

/** The menu a row is in, for turning it into a page and back. */
export function useMenuPages(): MenuPages {
  const pages = useContext(MenuPagesContext);
  if (pages === null) {
    throw new Error("useMenuPages is for a row rendered inside TripMenu.");
  }
  return pages;
}

interface MenuPageRowProps {
  /** The page's name, over it and to a screen reader. */
  readonly title: string;
  readonly content: ReactNode;
  readonly className: string;
  /** What the row says. */
  readonly children: ReactNode;
}

/**
 * A row that turns the menu into a page of its own rather than opening a
 * second panel over it. When the page is left, the focus comes back here,
 * where it went from.
 */
export function MenuPageRow({ title, content, className, children }: MenuPageRowProps) {
  const pages = useMenuPages();
  const trigger = useRef<HTMLButtonElement | null>(null);

  return (
    <button
      type="button"
      ref={trigger}
      aria-haspopup="dialog"
      // Whichever page is up, this row is hidden under it, so the only state
      // it is ever read in is the one with no page open.
      aria-expanded={pages.page !== null}
      onClick={() => {
        pages.open({
          title,
          content,
          onBack: () => {
            // Not scrolled to: on a phone the rows are still sliding in, and
            // scrolling to them would pull the sheet sideways.
            trigger.current?.focus({ preventScroll: true });
          },
        });
      }}
      className={className}
    >
      {children}
    </button>
  );
}

/**
 * The panel as a phone draws it, the way a leg's sheet is drawn: flush with
 * the window at the sides and the foot, rounded thirty at the top, as tall as
 * what is on it up to most of the window and scrolling inside itself past
 * that, with its last row 24px over its foot, as every sheet up from a
 * phone's foot ends, or clear of the phone's own bar there where that is
 * more.
 */
const SHEET =
  "max-lg:fixed max-lg:inset-x-0 max-lg:top-auto max-lg:bottom-0 max-lg:z-50 max-lg:mt-0 max-lg:max-h-[85dvh] max-lg:w-auto max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:rounded-t-[30px] max-lg:rounded-b-none max-lg:border-0 max-lg:px-4 max-lg:pt-[10px] max-lg:pb-[max(24px,env(safe-area-inset-bottom))]";

interface TripMenuProps {
  readonly label: string;
  readonly children: ReactNode;
}

/**
 * Everything that can be done to the trip as a whole, behind one button.
 *
 * Opened by a click and nothing else. It opened under the pointer for a
 * while, and a menu that unfolds because the pointer passed the corner on its
 * way somewhere else is a menu in the way; a press is the one signal that
 * means it. Clicking away or pressing Escape closes it.
 *
 * A row that has more to show than a row can hold turns the panel into its
 * page rather than opening a second panel over the first: the same box, wider
 * for the page, with the page's name and an arrow back to the rows across the
 * top. On a desk the box grows to the page as the rows slide out and the page
 * slides in, and back the other way (see menu-slide.css). Escape on a page
 * goes back; Escape on the rows closes the menu. The rows are kept in the
 * document while a page is up, only hidden, so the row that opened the page
 * is still there to take the focus back.
 *
 * On a phone the same panel comes up from the foot of the window as a sheet,
 * drawn as a leg's sheet is: the page dimmed under it, raised paper rounded
 * at the top under the deepest shadow, and a handle over the rows, which are
 * cards there. Nothing heads the rows: the trip they are about is named on
 * the page under the sheet. A page takes the whole sheet, under its name and
 * the arrow back, and slides in as a phone's own pages do, the rows going
 * out to the left and the sheet growing to the page, and back the other
 * way. A press on the dimmed page puts it away. The sheet rises
 * from under the window's foot as it opens and goes back down as it is put
 * away, the dimming coming and going with it (see phone-sheet.css). On a
 * desk the panel drops open from under the button and lifts back away as it
 * is put away, from the corner under the button (see drop-panel.css).
 */
export function TripMenu({ label, children }: TripMenuProps) {
  const [page, setPage] = useState<MenuPage | null>(null);
  /** A phone's sheet turning to a page or back, while it slides. */
  const [phoneTurn, setPhoneTurn] = useState<PhoneTurn | null>(null);
  /**
   * Whether the menu is open. On a phone, put away, it goes back down the
   * window showing what it showed, a page included, and the rows are put
   * back for its next opening only once it has gone, a turn it was put away
   * in the middle of let go of with them.
   */
  const sheet = usePhoneSheet(() => {
    setPage(null);
    setPhoneTurn(null);
  });
  const container = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const backButton = useRef<HTMLButtonElement | null>(null);
  /** The page just left, until the rows are drawn again and it can be told. */
  const returning = useRef<MenuPage | null>(null);
  /** The latest slide to a page or back, which alone clears the root once done. */
  const menuSlide = useRef<ViewTransition | null>(null);
  /** What the sheet holds, the rows or a page, which it grows or shrinks to as it turns. */
  const stage = useRef<HTMLDivElement | null>(null);
  const pageBox = useRef<HTMLDivElement | null>(null);
  const rowsBox = useRef<HTMLDivElement | null>(null);

  /**
   * The panel turned to a page, or back to the rows with null. On a desk it
   * slides there as a view transition (see menu-slide.css). On a phone the
   * sheet slides there as a phone's own pages do, by moving what it holds
   * rather than pictures of it, which a phone's browser may not nest (see
   * the effect below). At once wherever neither can be drawn, and for a
   * reader who has asked for less motion.
   */
  const turn = (to: MenuPage | null, way: MenuWay): void => {
    if (canSlideMenu()) {
      slideMenu(
        way,
        () => {
          setPage(to);
        },
        menuSlide,
      );
      return;
    }
    if (phoneSheetsSlide() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhoneTurn({
        way,
        leavingPage: way === "menu-back" ? page : null,
        fromHeight: stage.current?.offsetHeight ?? 0,
      });
    }
    setPage(to);
  };

  /**
   * A phone's sheet turning: going to a page, the rows go out to the left as
   * the page comes in from the right; going back, the page goes out to the
   * right as the rows come in from the left, both over the 250ms on the
   * curve a day slides on. What goes out is laid over what comes in, cut to
   * the sheet, and the sheet grows or shrinks from what it held to what it
   * holds over the same time, its top and its handle gliding up or down with
   * it rather than jumping. A turn started while one runs takes over from
   * wherever that one had got to.
   */
  useLayoutEffect(() => {
    if (phoneTurn === null) {
      return;
    }
    const box = stage.current;
    const pageElement = pageBox.current;
    const rowsElement = rowsBox.current;
    if (box === null || pageElement === null || rowsElement === null) {
      return;
    }
    const on = phoneTurn.way === "menu-on";
    const coming = on ? pageElement : rowsElement;
    const going = on ? rowsElement : pageElement;
    const moving = [
      box.animate(
        [{ height: `${String(phoneTurn.fromHeight)}px` }, { height: `${String(box.offsetHeight)}px` }],
        TURN_TIMING,
      ),
      coming.animate(
        [{ transform: `translateX(${on ? "100%" : "-100%"})` }, { transform: "none" }],
        TURN_TIMING,
      ),
      going.animate(
        [{ transform: "none" }, { transform: `translateX(${on ? "-100%" : "100%"})` }],
        { ...TURN_TIMING, fill: "forwards" },
      ),
    ];
    const [, arriving] = moving;
    if (arriving !== undefined) {
      arriving.onfinish = () => {
        setPhoneTurn(null);
      };
    }
    return () => {
      for (const one of moving) {
        one.cancel();
      }
    };
  }, [phoneTurn]);

  const back = (): void => {
    returning.current = page;
    turn(null, "menu-back");
  };

  /**
   * Put away from inside: by Escape, by the dimmed page, or by a page whose
   * work is done. The focus goes back to the button that opened it, rather
   * than to nothing as the panel it was in leaves. Not a press somewhere
   * else, which has put the focus where it wanted.
   */
  const putAway = (): void => {
    sheet.close();
    button.current?.focus();
  };

  // Built afresh each render rather than memoised: the menu renders when it
  // opens, closes or turns a page, and its rows are all that read this.
  const pages: MenuPages = {
    page,
    open: (next) => {
      turn(next, "menu-on");
    },
    back,
    close: putAway,
  };

  /**
   * A page arriving takes the focus to its way back, which is its first
   * control; the rows coming back hand it to the row that left them. Both
   * after the render, since neither can be focused until it is drawn, and
   * neither scrolled to: on a phone each is still sliding in, and scrolling
   * to it would pull the sheet sideways.
   */
  useEffect(() => {
    if (page !== null) {
      backButton.current?.focus({ preventScroll: true });
    } else if (returning.current !== null) {
      returning.current.onBack();
      returning.current = null;
    }
  }, [page]);

  useOutsidePress(container, sheet.up, sheet.close);

  /** The page on show, or the one sliding out as a phone's sheet goes back to the rows. */
  const shownPage = page ?? phoneTurn?.leavingPage ?? null;
  const pageLeaving = page === null && shownPage !== null;
  const rowsLeaving = phoneTurn?.way === "menu-on" && page !== null;

  return (
    <div
      ref={container}
      className="relative flex-none"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          // A page on a sheet already on its way down goes down with it.
          if (page !== null && sheet.up) {
            back();
          } else {
            putAway();
          }
        }
      }}
    >
      <button
        type="button"
        ref={button}
        // Its name under the pointer as well, since three dots say there is
        // more and not what. Named by that title alone while the menu is
        // shut, and by the label while it is open and the title is put away
        // from over it: both at once, and the title is read again after the
        // name as a description.
        aria-label={sheet.up ? label : undefined}
        title={sheet.up ? undefined : label}
        aria-expanded={sheet.up}
        onClick={() => {
          if (sheet.up) {
            sheet.close();
          } else {
            sheet.open();
          }
        }}
        // Thirty-two, a little over the name's line of thirty, so it sits in
        // the round end of the pill the row is with a pixel of the pill's
        // padding either side of it. Taller and this one button would set
        // the height of the whole name row. On a phone there is no pill, and
        // it is the one round button at the right of the name, forty four
        // across on raised paper inside a hairline, a finger's size as drawn.
        className={`grid h-8 w-8 place-items-center rounded-pill border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta max-lg:h-11 max-lg:w-11 max-lg:border-[1.5px] ${FINGER_ROOM} ${
          sheet.up
            ? "border-terracotta-800 bg-terracotta-800 text-paper"
            : "border-rule bg-transparent text-ink-muted hover:bg-neutral-200 hover:text-ink max-lg:bg-paper-raised max-lg:text-ink"
        }`}
      >
        <MoreIcon size={16} strokeWidth={2.75} />
      </button>

      {sheet.drawn ? (
        <>
          {/* The page dimmed under the sheet on a phone, and the press that
              puts the sheet away. Inside the menu, so that press is not one
              the menu hears as outside itself. */}
          <div
            aria-hidden="true"
            onClick={putAway}
            className={`fixed inset-0 z-50 touch-none bg-ink/35 lg:hidden ${sheet.dimClass}`}
          />
          <div
            role={page === null ? "menu" : "dialog"}
            aria-label={page === null ? label : page.title}
            // On its way down a phone's window nothing on it answers, and a
            // press there lands on the dimmed page under it.
            inert={!sheet.up}
            onAnimationEnd={sheet.onSheetAnimationEnd}
            // Close under the button, so the menu reads as what the button
            // opened rather than as a panel that appeared near it. Wider and
            // more padded as a page, the way the panels off this menu were.
            // The rows' panel is 172 across, or as wide as its longest row
            // where that is more, which only an iPad's Add to Home Screen is.
            className={`trip-menu-panel absolute top-full right-0 z-40 mt-[6px] origin-top-right rounded-panel border border-rule bg-paper-raised shadow-lg ${
              page === null
                ? "w-max min-w-[172px] p-[6px]"
                : "w-[min(320px,calc(100vw-2rem))] p-[14px]"
            } ${SHEET} ${sheet.sheetClass}`}
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-4 h-[5px] w-10 rounded-pill bg-ink/20 lg:hidden"
            />
            <MenuPagesContext value={pages}>
              {/* What the sheet holds, which a phone's sheet grows or shrinks
                  to as it turns, cutting what slides to itself meanwhile. */}
              <div
                ref={stage}
                className={phoneTurn === null ? undefined : "relative overflow-hidden"}
              >
                {/* The page, under its name and the way back, held together
                    so a desk's panel can slide it in and out as one (see
                    menu-slide.css), and a phone's sheet too. Going back on a
                    phone it is drawn on, laid over the rows coming in, until
                    it has slid out. */}
                {shownPage === null ? null : (
                  <div
                    ref={pageBox}
                    inert={pageLeaving}
                    className={`trip-menu-page ${pageLeaving ? "absolute inset-x-0 top-0" : ""}`}
                  >
                    <div className="flex items-center gap-2 max-lg:mb-4">
                      <button
                        type="button"
                        ref={backButton}
                        onClick={back}
                        aria-label="Back to the menu"
                        // A negative margin takes it out to the panel's edge, so
                        // the arrow sits where the rows' glyphs did.
                        className={`-ml-1 grid h-7 w-7 shrink-0 place-items-center rounded-pill text-ink-muted hover:bg-neutral-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${FINGER_ROOM}`}
                      >
                        <ArrowLeftIcon size={15} strokeWidth={2.75} />
                      </button>
                      <p className="font-display text-place text-ink max-lg:text-lead">
                        {shownPage.title}
                      </p>
                    </div>
                    {shownPage.content}
                  </div>
                )}
                {/* Eight apart on a phone, where each row is a card. Going to a
                    page on a phone they are drawn on, laid over the page coming
                    in, until they have slid out. */}
                <div
                  ref={rowsBox}
                  hidden={page !== null && !rowsLeaving}
                  inert={rowsLeaving}
                  className={`trip-menu-rows max-lg:flex max-lg:flex-col max-lg:gap-2 ${rowsLeaving ? "absolute inset-x-0 top-0" : ""}`}
                >
                  {children}
                </div>
              </div>
            </MenuPagesContext>
          </div>
        </>
      ) : null}
    </div>
  );
}
