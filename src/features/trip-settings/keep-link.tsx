"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { EmailLinkAnswer } from "@/server/email/email-edit-link";
import { BookmarkIcon, MailIcon } from "@/ui/icons";
import { keepTabInside } from "@/ui/keep-tab-inside";
import { useHydrated } from "@/ui/use-hydrated";
import "@/ui/phone-sheet.css";
import "@/ui/confirm-dialog.css";
import { EMAIL_WAY, EmailLinkForm } from "./email-link-form";
import { bookmarkKeys, emailToSelfHref } from "./keep-link-text";
import { LinkPill, useCopying } from "./link-pill";

/** Over the pill, as the Share page names its links: bold, at the interface's own step. */
const LABEL = "mt-4 text-small/none font-semibold text-ink";

/**
 * Bookmarking is the browser's to do, so it is said rather than pressed, its
 * glyph on its first line where the words run to two.
 */
const SAID = "flex items-start gap-2 py-[3px] text-body/[1.35] text-ink-muted";

/**
 * The keys, in the body's own face and a step down, on a sunken key cap: a
 * browser's own face for keys is a third family, which this product has none of.
 */
const KEYS =
  "rounded-[5px] border border-rule bg-paper-sunken px-[5px] py-[2px] font-body text-small/none font-semibold text-ink";

/**
 * The way out, a word as a question's way out is: everything here is a way to
 * keep the link, and none of them is pressed for the panel to go.
 */
const DONE =
  "inline-flex h-[34px] items-center justify-center rounded-pill px-4 text-small/none font-semibold text-ink-muted hover:bg-neutral-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta max-lg:h-11 max-lg:px-5";

interface KeepLinkProps {
  readonly slug: string;
  readonly editKey: string;
  /** What the trip is called, for the subject of an email written in one's own mail app. */
  readonly title: string;
  /**
   * Sends the link from plan2go to an address typed for it, or null where
   * sending is not switched on, when the link opens one's own mail app instead.
   */
  readonly onEmail: ((address: string) => Promise<EmailLinkAnswer>) | null;
}

/**
 * Said once, over a trip the front page has only just opened: keep this
 * link. There are no accounts, so the edit link is the only way back to
 * changing the trip, and a link nobody kept is a trip nobody can change again.
 * It is said before anything is planned, while the link is the one in the bar
 * and nothing has been lost yet.
 *
 * The link in its pill with the button that copies it, as the Share page has
 * it, then the two other ways to keep it: an email to oneself, sent by plan2go
 * to an address typed for it (or, where sending is not switched on, a new
 * message in one's own mail app with the link in it), and a bookmark, whose
 * keys are named where there is a keyboard to press them on and the browser's
 * menu where there is a finger instead.
 *
 * Laid over the page as a question is, in the middle of it on a desk and as a
 * sheet up from the foot on a phone, coming and going as one does, with the
 * keys kept inside it until it goes. The page is dimmed behind it and not
 * softened: nothing here is about to be lost, and softening is kept for the
 * questions before what cannot be taken back. It goes by Done, by Escape, or
 * by a press on the page behind; after that only the Share page has the links.
 *
 * Drawn once the page is in a browser, which alone knows the address it is
 * read at and can lay anything over the page.
 */
export function KeepLink({ slug, editKey, title, onEmail }: KeepLinkProps) {
  const browser = useHydrated();
  const [open, setOpen] = useState(true);
  /** Drawn: being said, or put away and on its way out. */
  const [drawn, setDrawn] = useState(true);
  const leaving = drawn && !open;
  const panel = useRef<HTMLDivElement | null>(null);
  const heading = useId();
  const reason = useId();
  const { copied, failed, copy } = useCopying<"edit">();

  // The panel itself takes the focus as it arrives, rather than one of its
  // buttons: a screen reader reads its heading and why, and a key pressed
  // next goes to the link. A ring on a button the page opened with read as
  // a choice already made.
  useEffect(() => {
    if (browser) {
      panel.current?.focus();
    }
  }, [browser]);

  if (!browser || !drawn) {
    return null;
  }

  const origin = window.location.origin;
  const viewUrl = `${origin}/t/${slug}`;
  const editUrl = `${viewUrl}/edit/${editKey}`;
  const putAway = (): void => {
    setOpen(false);
  };

  return createPortal(
    <div
      // On its way out nothing on it answers, and a press lands on the page.
      inert={leaving}
      onMouseDown={(event) => {
        event.stopPropagation();
      }}
      // Over every layer of the page, the search's 50 on a desk included. It
      // arrives with the page, and arriving by Next's own navigation, as from
      // the front page, it is put in the document before the planner, which
      // at the same layer then stood over its dimming.
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 max-lg:items-end max-lg:p-0"
    >
      <div
        aria-hidden="true"
        onClick={putAway}
        className={`absolute inset-0 touch-none bg-ink/30 ${
          leaving ? "question-dim-leaving" : "question-dim-arriving"
        }`}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={heading}
        aria-describedby={reason}
        tabIndex={-1}
        onAnimationEnd={(event) => {
          // The last of its own going to end, a desk's card shrinking away or
          // a phone's sheet going down, not anything moving inside it.
          if (
            leaving &&
            event.target === event.currentTarget &&
            (event.animationName === "question-shrink-out" ||
              event.animationName === "phone-sheet-out")
          ) {
            setDrawn(false);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            putAway();
            return;
          }
          keepTabInside(event);
        }}
        // As a question's panel, a little wider for the link; on a phone a
        // sheet flush with the window at the sides and the foot, rounded thirty
        // at the top. Scrolled inside itself where the window is too short to
        // hold it, a phone turned on its side, so Done is never out of reach.
        className={`relative max-h-[calc(100dvh-2rem)] w-[min(400px,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-panel border border-rule bg-paper-raised p-[18px] text-left shadow-lg outline-none max-lg:max-h-[calc(100dvh-12px)] max-lg:w-full max-lg:rounded-t-[30px] max-lg:rounded-b-none max-lg:border-0 max-lg:px-5 max-lg:pt-[10px] max-lg:pb-[max(24px,env(safe-area-inset-bottom))] ${
          leaving ? "question-leaving" : "question-arriving"
        }`}
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-[5px] w-10 rounded-pill bg-ink/20 lg:hidden" />
        <h2 id={heading} className="font-display text-lead text-ink">
          Save your editing link
        </h2>
        <p id={reason} className="mt-[6px] text-body text-ink-muted">
          There are no accounts on plan2go, so this link is the only way back in to change
          this trip. Save it somewhere you will find it again.
        </p>

        <p className={LABEL}>Editing link</p>
        <LinkPill
          label="Editing link"
          url={editUrl}
          copied={copied === "edit"}
          onCopy={() => {
            copy("edit", editUrl);
          }}
        />
        {failed ? (
          <p className="mt-2 text-meta/none text-ink-muted">
            Copying was blocked. Select the link instead.
          </p>
        ) : null}

        <div className="mt-3 flex flex-col gap-1">
          {onEmail === null ? (
            <a href={emailToSelfHref({ title, editUrl, viewUrl })} className={EMAIL_WAY}>
              <MailIcon size={16} strokeWidth={2.4} className="shrink-0" />
              Email it to yourself
            </a>
          ) : (
            <EmailLinkForm onEmail={onEmail} />
          )}
          <p className={`${SAID} pointer-coarse:hidden`}>
            <BookmarkIcon size={16} strokeWidth={2.4} className="mt-px shrink-0" />
            <span>
              Press <kbd className={KEYS}>{bookmarkKeys(navigator.userAgent)}</kbd> to bookmark
              this page
            </span>
          </p>
          <p className={`${SAID} pointer-fine:hidden`}>
            <BookmarkIcon size={16} strokeWidth={2.4} className="mt-px shrink-0" />
            <span>Bookmark this page from your browser&apos;s menu</span>
          </p>
        </div>

        <p className="mt-4 text-meta text-ink-muted">
          Anyone with this link can change the trip. For everyone else there is a read only
          link, under Share in the trip&apos;s menu.
        </p>

        <div className="mt-4 flex justify-end">
          <button type="button" onClick={putAway} className={DONE}>
            Done
          </button>
        </div>

        <p aria-live="polite" className="sr-only">
          {copied === "edit" ? "Editing link copied." : ""}
        </p>
      </div>
    </div>,
    document.body,
  );
}
