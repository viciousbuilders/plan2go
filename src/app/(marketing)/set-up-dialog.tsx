"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon } from "@/ui/icons";
import "@/ui/phone-sheet.css";
import { useSlidingPill } from "@/ui/use-sliding-pill";
import type { AppId } from "./app-guides";
import { APP_GUIDES, AppSteps } from "./app-guides";
import "./set-up-dialog.css";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/** Tailwind's sm, from which the steps are a card over the page rather than a sheet. */
const CARD_WINDOW = "(min-width: 40rem)";

/**
 * Scrolls a phone's row of apps so the app stands in its middle, as far as
 * the row goes: gliding there as it is chosen, at once as the dialog opens on
 * it, and at once for a reader who asked for less motion. A desk's row does
 * not scroll, and this does nothing there.
 */
function centreInRow(app: HTMLElement, glide: boolean): void {
  const row = app.parentElement;
  if (row === null) {
    return;
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  row.scrollTo({
    left: app.offsetLeft - (row.clientWidth - app.offsetWidth) / 2,
    behavior: glide && !still ? "smooth" : "auto",
  });
}

/** The steps slide over the row's pill's 250ms on its curve, so the two move as one. */
const STEPS_SLIDE: KeyframeAnimationOptions = {
  duration: 250,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

/** The 24px a desk keeps between its two months, kept between two apps' steps as they pass. */
const STEPS_APART = 24;

/** Where steps sliding stand across their box now, or null for steps at rest. */
function standingAt(steps: Element): number | null {
  return steps.getAnimations().length === 0
    ? null
    : new DOMMatrixReadOnly(getComputedStyle(steps).transform).m41;
}

/**
 * Slides the steps across their box from the app left's to the chosen app's,
 * on a desk's card and a phone's sheet alike: the app left's go out on one
 * side as the chosen app's come in on the other, a later app's from the right
 * and an earlier's from the left, as days and months do, their own width and
 * 24px apart, so the two pass as neighbours, cut to the box as they go.
 *
 * Steps in sight are kept in sight by their slide, which holds them visible
 * over the hiding of an app not chosen and lets go as it ends. Chosen again
 * while they slide, they go on as one strip from where they stand rather
 * than being thrown back to their place first: steps on their way out come
 * back from where they are, and steps on their way in go out from where they
 * are, with any still going beyond them; steps in the way of the chosen
 * app's are let go of. At once for a reader who asked for less motion.
 */
function slideSteps(box: HTMLElement, from: number, to: number): void {
  const going = box.children.item(from);
  const coming = box.children.item(to);
  if (
    !(going instanceof HTMLElement) ||
    coming === null ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  const apart = going.offsetWidth + STEPS_APART;
  const goingAt = standingAt(going) ?? 0;
  const comingAt = standingAt(coming) ?? goingAt + (to > from ? apart : -apart);
  for (const steps of box.children) {
    const at = steps === going ? goingAt : steps === coming ? comingAt : standingAt(steps);
    for (const one of steps.getAnimations()) {
      one.cancel();
    }
    if (at === null || (steps !== going && steps !== coming && Math.abs(at - comingAt) < apart)) {
      continue;
    }
    const held = steps === coming ? {} : { visibility: "visible" };
    steps.animate(
      [
        { transform: `translateX(${String(at)}px)`, ...held },
        { transform: `translateX(${String(at - comingAt)}px)`, ...held },
      ],
      STEPS_SLIDE,
    );
  }
}

interface SetUpDialogProps {
  /** Whether the dialog is up over the page. */
  readonly open: boolean;
  /** The app whose steps are shown. */
  readonly app: AppId;
  /** The deployment's MCP address, which the steps give to copy. */
  readonly address: string;
  readonly onPick: (app: AppId) => void;
  readonly onClose: () => void;
}

/**
 * The steps for connecting plan2go by hand, app by app, in the browser's own
 * modal dialog, which keeps the keyboard inside it, puts the page behind out
 * of reach, closes on Escape, and gives the focus back to the button that
 * opened it. A press on the dimmed page around it closes it too.
 *
 * One card in the front page's own manner, its form card's corners and
 * hairline on the fields' raised paper, with nothing in it said twice: its
 * heading, the apps in one row of pills, and the chosen app's steps under
 * them. The row says which app the steps are for, so they have no heading
 * of their own. On a desk the card stands over the page, dimmed and blurred;
 * on a phone it is a sheet up from the foot of the window, its row of apps
 * scrolling sideways and the steps under it scrolling on their own. The
 * sheet rises from under the window's foot as it opens and goes back down
 * however it is put away, Close, Escape or a press on the dimmed page (see
 * set-up-dialog.css); the card on a desk appears and goes at once.
 *
 * Every app's steps are drawn in the one place and all but the chosen one
 * hidden, so the card is as tall as the longest of them and keeps its height
 * as the reader moves between apps.
 */
export function SetUpDialog({ open, app, address, onPick, onClose }: SetUpDialogProps) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const appRow = useSlidingPill<HTMLDivElement>(APP_GUIDES.findIndex((one) => one.id === app));
  /**
   * The sheet put away on a phone and on its way back down the window, the
   * dialog still open until it is out of it. Nothing on it answers then.
   */
  const [leaving, setLeaving] = useState(false);
  /** The box the steps are drawn in, one app's over another's. */
  const stepsBox = useRef<HTMLDivElement | null>(null);

  /**
   * Another app chosen from the row: its steps slide in over the app left's
   * (see slideSteps), and a phone's row brings the app to its middle.
   */
  const choose = (next: AppId, pressed: HTMLElement): void => {
    if (next !== app) {
      if (stepsBox.current !== null) {
        slideSteps(
          stepsBox.current,
          APP_GUIDES.findIndex((one) => one.id === app),
          APP_GUIDES.findIndex((one) => one.id === next),
        );
      }
      onPick(next);
    }
    centreInRow(pressed, true);
  };

  /** Closes it: on a phone by sending the sheet down first, on a desk at once. */
  const putAway = (): void => {
    const box = dialog.current;
    if (box === null || !box.open) {
      return;
    }
    if (window.matchMedia(CARD_WINDOW).matches) {
      box.close();
      return;
    }
    setLeaving(true);
  };

  useEffect(() => {
    const box = dialog.current;
    if (box === null) {
      return;
    }
    if (open && !box.open) {
      box.showModal();
      // The app chosen in sight from the start, wherever the row was left.
      const chosen = appRow.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (chosen !== null && chosen !== undefined) {
        centreInRow(chosen, false);
      }
    } else if (!open && box.open) {
      box.close();
    }
  }, [open, appRow]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape, which would close it at once. A browser that will not let
        // that be held back, as a second Escape in a row may not, closes it.
        if (event.cancelable) {
          event.preventDefault();
          putAway();
        }
      }}
      onClose={() => {
        setLeaving(false);
        onClose();
      }}
      onAnimationEnd={(event) => {
        // The sheet's own going, not its dimmed page's or anything inside.
        if (leaving && event.target === event.currentTarget && event.pseudoElement === "") {
          dialog.current?.close();
        }
      }}
      onClick={(event) => {
        // The dialog itself is only ever the target of a press on the page
        // dimmed around it: everything inside is drawn by the box it holds.
        if (event.target === event.currentTarget) {
          putAway();
        }
      }}
      className={`set-up-sheet ${leaving ? "set-up-leaving" : ""} m-auto h-fit max-h-[calc(100dvh-48px)] w-[calc(100%-48px)] max-w-[744px] flex-col overflow-hidden rounded-card border border-rule bg-paper-raised p-0 text-ink shadow-lg backdrop:bg-ink/22 backdrop:backdrop-blur-[10px] open:flex max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none max-sm:border-b-0`}
    >
      <div
        inert={leaving}
        className="flex min-h-0 flex-1 flex-col gap-5 p-7 max-sm:gap-4 max-sm:px-5 max-sm:pt-2 max-sm:pb-[max(28px,env(safe-area-inset-bottom))]"
      >
        {/* The sheet's handle, which says it came up from the foot of the window. */}
        <div
          aria-hidden="true"
          className="h-[5px] w-9 flex-none self-center rounded-pill bg-neutral-300 sm:hidden"
        />

        <div className="flex items-center justify-between gap-4">
          {/* In the display face and weight of the page's own headline. */}
          <h2
            id={titleId}
            className="font-display text-[24px] leading-[1.14] font-semibold tracking-[-0.01em]"
          >
            Set it up manually
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={putAway}
            className={`-mr-2 grid size-9 flex-none place-items-center rounded-pill text-ink-muted hover:bg-terracotta-100 hover:text-ink ${FOCUS}`}
          >
            <CloseIcon size={16} strokeWidth={2.75} />
          </button>
        </div>

        {/* The apps as pills like the page's fields, the chosen one in the
            accent's tint as the page's Copy the message is, at the same
            weight, so choosing one does not widen its name and nudge the
            row along. One row that wraps on a desk; on a phone one row that
            scrolls sideways, run out to the sheet's edges, with room above
            and below it for the keys' ring, which the scroll would cut. The
            card is 744px wide at most so all seven fit on a desk's one row,
            674px of them in its 686, since Cursor became Grok Build.

            The tint is one pill for the row, slid along to the app chosen as
            the bar of views' is (see use-sliding-pill), the words going from
            one colour to the other over the same 250ms; only the words, so a
            pointer over an app changes its outline at once, as a hover does
            everywhere else. On a phone the row also scrolls the app chosen
            to its middle, so one half off the sheet's edge comes wholly into
            sight with the next beside it. */}
        <div
          ref={appRow}
          role="group"
          aria-label="Your AI app"
          className="set-up-apps group/apps relative -my-1 flex flex-none gap-1.5 py-1 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:[scrollbar-width:none] sm:flex-wrap"
        >
          <span aria-hidden="true" className="sliding-pill rounded-pill bg-terracotta-200" />
          {APP_GUIDES.map((one) => {
            const chosen = one.id === app;
            return (
              <button
                key={one.id}
                type="button"
                aria-pressed={chosen}
                onClick={(event) => {
                  choose(one.id, event.currentTarget);
                }}
                // Over the sliding pill, which a button not positioned would
                // be drawn under.
                className={`relative flex h-9 flex-none items-center rounded-pill border px-3 text-[14px] leading-none font-medium whitespace-nowrap transition-[color] duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${FOCUS} ${
                  chosen
                    ? "border-transparent bg-terracotta-200 text-terracotta-800 group-data-[placed]/apps:bg-transparent"
                    : "border-rule text-ink hover:border-rule-strong"
                }`}
              >
                {one.label}
              </button>
            );
          })}
        </div>

        {/* Room round the steps for the keys' ring on what is at their
            edges, an Add to link or a Copy, which the scroll would cut.
            Never scrolled sideways: the steps slide across it as another app
            is chosen, the app left's going out on one side as the chosen
            app's come in on the other, cut to it as they go. */}
        <div
          ref={stepsBox}
          className="scroll-quiet -m-1 grid min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-1"
        >
          {APP_GUIDES.map((one) => {
            const chosen = one.id === app;
            return (
              <div
                key={one.id}
                inert={!chosen}
                className={`min-w-0 [grid-area:1/1] ${chosen ? "" : "invisible"}`}
              >
                <AppSteps guide={one} address={address} />
              </div>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
