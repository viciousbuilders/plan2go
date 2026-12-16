"use client";

import type { Ref } from "react";
import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@/ui/icons";

/**
 * The round button at the end of the pill that copies its link, drawn as the
 * starter page's copy boxes draw theirs: a pair of sheets in the accent, on
 * the accent's lightest tint under the pointer, and a tick in sage for a
 * moment once it has copied. On a phone it answers a finger over the room
 * round it, out to forty, and is drawn no larger.
 */
const COPY =
  "relative grid size-8 shrink-0 place-items-center rounded-pill hover:bg-terracotta-100 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta max-lg:before:absolute max-lg:before:-inset-1";

/**
 * The link and the button that copies it share one sunken pill, so the two
 * read as one thing: this link, and the way to take it. The link is readable and
 * selectable rather than hidden behind the button, so a browser with no
 * clipboard to write to still hands it over.
 */
const LINK_PILL = "mt-[5px] flex items-center gap-1 rounded-pill bg-paper-sunken py-[3px] pr-[3px] pl-3";

/**
 * The field fills the height of the pill rather than the height of its own
 * text. Padded to its words it came to twenty-two pixels, and a pointer
 * target may not be under twenty-four; stretched, it is the thirty-two the
 * copy button beside it makes the pill, so the whole pill is the target and
 * nothing grew to make it one.
 */
// `outline-none` sets the outline's style to none for every state, the
// keyboard's included, so the ring says solid again for itself; without it
// the ring had its width, offset and colour and was never drawn.
// Scrolled along the link it is cut at its edges rather than shortened to its
// "…" (see LinkPill).
const LINK_FIELD =
  "min-w-0 flex-1 self-stretch truncate bg-transparent text-small/none text-ink-muted outline-none data-scrolled:text-clip focus-visible:rounded-[4px] focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-terracotta";

/** Long enough to read, short enough that the panel is not left saying it. */
const COPIED_MS = 2000;

/** What copying a link has come to, for as many links as one panel holds. */
export interface Copying<Which extends string> {
  /** Which link has just been copied, for the tick, or null. */
  readonly copied: Which | null;
  /** Whether the browser refused the clipboard, for the line saying so. */
  readonly failed: boolean;
  readonly copy: (which: Which, url: string) => void;
}

/**
 * Copying, with the tick on the link that went and on no other: the panel's
 * links share one answer, so a second copy takes the first one's tick away.
 */
export function useCopying<Which extends string>(): Copying<Which> {
  const [copied, setCopied] = useState<Which | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (copied === null) {
      return;
    }
    const timer = setTimeout(() => {
      setCopied(null);
    }, COPIED_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [copied]);

  const copy = (which: Which, url: string): void => {
    void navigator.clipboard.writeText(url).then(
      () => {
        setFailed(false);
        setCopied(which);
      },
      () => {
        // A page served over plain http has no clipboard to write to. The field
        // beside the button is the answer there, so nothing is lost.
        setCopied(null);
        setFailed(true);
      },
    );
  };

  return { copied, failed, copy };
}

interface LinkPillProps {
  /** What the link is, named to a screen reader, as "Editing link". */
  readonly label: string;
  readonly url: string;
  /** Whether this link has just been copied, for the tick. */
  readonly copied: boolean;
  readonly onCopy: () => void;
  /** For a panel that hands its first focus to the copy button. */
  readonly buttonRef?: Ref<HTMLButtonElement>;
}

/** One link in its sunken pill, with the button that copies it at its end. */
export function LinkPill({ label, url, copied, onCopy, buttonRef }: LinkPillProps) {
  /**
   * Whether the field has been scrolled along the link, as a trackpad or a
   * wheel over it does without the field being pressed. Chrome draws the link
   * shortened to fit with its "…" and then moves that along with the scroll,
   * so a field scrolled at all went empty. Away from its start the link is
   * drawn whole and cut at the field's edges, as Firefox draws it of itself,
   * and back at its start it is shortened again.
   */
  const [scrolled, setScrolled] = useState(false);

  return (
    <div className={LINK_PILL}>
      <input
        readOnly
        value={url}
        aria-label={label}
        onFocus={(event) => {
          event.target.select();
        }}
        onScroll={(event) => {
          setScrolled(event.currentTarget.scrollLeft > 0);
        }}
        data-scrolled={scrolled ? "" : undefined}
        className={LINK_FIELD}
      />
      <button
        ref={buttonRef}
        type="button"
        onClick={onCopy}
        aria-label={`Copy the ${label.toLowerCase()}`}
        title={copied ? "Copied" : "Copy"}
        className={`${COPY} ${copied ? "text-sage-800" : "text-terracotta-700"}`}
      >
        {copied ? (
          <CheckIcon size={18} strokeWidth={2.75} />
        ) : (
          <CopyIcon size={18} strokeWidth={2.75} />
        )}
      </button>
    </div>
  );
}
