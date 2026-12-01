"use client";

import { useRef } from "react";
import { CheckIcon, CopyIcon } from "@/ui/icons";
import { useCopy } from "./use-copy";

interface CopyBoxProps {
  /** What the box shows and the button copies. */
  readonly text: string;
  /** What the button copies, as a screen reader hears it: "the address". */
  readonly what: string;
}

/**
 * Code to copy, in the dialog's steps: in the code face on the page's own
 * ground inside a hairline, broken wherever a line runs out, with a round
 * button in its top corner that copies it, drawn as a pair of sheets and as
 * a tick for a moment once it has. Where the browser keeps the clipboard from
 * the page, the code is selected instead, for the keyboard to copy, and a
 * sentence under it says so.
 */
export function CopyBox({ text, what }: CopyBoxProps) {
  const shown = useRef<HTMLPreElement | null>(null);
  const { state, copy, said } = useCopy(text, shown, what);
  const copied = state === "copied";

  return (
    <div>
      <div className="relative rounded-chip border border-rule bg-paper py-2.5 pr-12 pl-3.5">
        <pre
          ref={shown}
          className="font-mono text-[13px] leading-normal font-medium break-all whitespace-pre-wrap text-ink"
        >
          {text}
        </pre>
        <button
          type="button"
          aria-label={`Copy ${what}`}
          title={copied ? "Copied" : "Copy"}
          onClick={() => {
            void copy();
          }}
          className={`absolute top-1 right-1 grid size-8 place-items-center rounded-pill hover:bg-terracotta-100 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${
            copied ? "text-sage-800" : "text-terracotta-700"
          }`}
        >
          {copied ? (
            <CheckIcon size={16} strokeWidth={2.75} />
          ) : (
            <CopyIcon size={16} strokeWidth={2.75} />
          )}
        </button>
      </div>
      <p
        role="status"
        className={state === "refused" ? "mt-2 text-[13px] leading-normal text-ink-muted" : "sr-only"}
      >
        {said}
      </p>
    </div>
  );
}
