"use client";

import { useRef, useState } from "react";
import type { AppId } from "./app-guides";
import { APP_GUIDES, AddTo, claudeAddLink } from "./app-guides";
import { FIELD_LABEL } from "./field-styles";
import { SetUpDialog } from "./set-up-dialog";
import { useCopy } from "./use-copy";
import { useClientInAddress, useMcpAddress } from "./use-mcp-address";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/** A link in the words of a line: the accent's text shade, bold and underlined. */
const LINK = "font-bold whitespace-nowrap underline underline-offset-[3px]";

/**
 * The other way to plan a trip: by asking an AI, which reaches plan2go
 * through the MCP server every deployment serves. Under the form, with no
 * card of its own, so it reads as the way round rather than the way in, and
 * said in words a reader who has never heard of MCP can follow.
 *
 * In from the card's edges as far as the fields inside it are, so its
 * heading stands under the city's label and its button is as wide as the
 * fields. The button is Add to Claude, the one chat app every plan of which
 * can add plan2go: ChatGPT can only on its plans for workplaces and schools,
 * with developer mode on. It opens Claude's own Add custom connector form, in
 * a tab of its own, with plan2go's name and address filled in, which nothing
 * pasted into a chat can do: no chat app can add a connector from inside a
 * chat. The line under it says what is left to do in Claude: Continue and
 * Add, and plan2go turned on in a chat.
 *
 * For any other AI, a message to copy into its chat, from a link in the line
 * after, which says Copied for a moment once it has. The message carries the
 * deployment's own MCP address and asks the AI to add it if it can, which an
 * agent that changes its own settings does, and if not to give short steps
 * for adding it as a custom connector. Asked only to add it, as the message
 * first did, a chat app's every answer began with what it could not do.
 * Then it asks the AI to ask the reader where and when they are going, so
 * the chat goes on into the trip. The address is not at the end of a
 * sentence, where an app can take the full stop into the link. The message
 * is not shown: the reader sees it in the chat as they paste it. Where the
 * browser keeps the clipboard from the page, it is shown under the lines
 * after all, selected, for the keyboard to copy.
 *
 * "set it up manually" opens the steps app by app, in a dialog over the
 * page. They open on the app chosen last, kept in the page's address as
 * `?client=`, so the same link brings the reader back to the same app's
 * steps.
 */
export function AiBox() {
  const address = useMcpAddress();
  const inAddress = useClientInAddress();
  const [picked, setPicked] = useState<AppId | null>(null);
  const [open, setOpen] = useState(false);
  const app = picked ?? APP_GUIDES.find((one) => one.id === inAddress)?.id ?? "claude";
  const sentence = `Help me connect plan2go so you can plan my trip. Its MCP server is ${address} and needs no sign-in. If you can add it yourself, add it. If not, just give me short steps to add it as a custom connector in this app's settings. Once it's connected, ask me where I'm going and when.`;
  const shown = useRef<HTMLParagraphElement | null>(null);
  const { state, copy, said } = useCopy(sentence, shown, "the message");
  const copied = state === "copied";

  const pick = (next: AppId): void => {
    setPicked(next);
    const url = new URL(window.location.href);
    url.searchParams.set("client", next);
    window.history.replaceState(null, "", url);
  };

  return (
    <div className="flex flex-col gap-2 px-[29px]">
      {/* Set as the city's label is, in the body face and its spacing,
          which the site's base would give a heading in the planner's. */}
      <h2 className={`font-body tracking-normal ${FIELD_LABEL}`}>Or plan it with AI</h2>

      <AddTo app="Claude" href={claudeAddLink(address)} newTab wide />

      {/* What is left to do in Claude, as its form and help page name it,
          checked 8 December 2026. The aside about signing in kept on one
          line. */}
      <p className="text-[13px] leading-normal text-pretty text-ink-muted">
        In Claude, select Continue, then Add{" "}
        <span className="whitespace-nowrap">(no sign-in needed)</span>. Then turn plan2go on in a
        chat and ask for your trip.
      </p>

      {/* Each link kept on one line with what follows it, its comma and
          the or with what it offers, so a narrow line breaks between the
          two and never starts on a comma or ends on an or. */}
      <p className="text-[13px] leading-normal text-pretty text-ink-muted">
        Using another AI?{" "}
        <span className="whitespace-nowrap">
          <button
            type="button"
            onClick={() => {
              void copy();
            }}
            className={`${LINK} ${FOCUS} ${
              copied ? "text-sage-800" : "text-terracotta-800 hover:text-terracotta-900"
            }`}
          >
            {copied ? "Copied" : "Copy the message"}
          </button>
          ,
        </span>{" "}
        <span className="whitespace-nowrap">
          or{" "}
          <button
            type="button"
            onClick={() => {
              setOpen(true);
            }}
            className={`${LINK} text-terracotta-800 hover:text-terracotta-900 ${FOCUS}`}
          >
            set it up manually
          </button>
          .
        </span>
      </p>

      {state === "refused" ? (
        <p
          ref={shown}
          className="rounded-panel border border-rule bg-paper-raised px-4 py-3 text-[14px] leading-normal text-ink [overflow-wrap:anywhere]"
        >
          {sentence}
        </p>
      ) : null}

      <p
        role="status"
        className={state === "refused" ? "text-[13px] leading-normal text-ink-muted" : "sr-only"}
      >
        {said}
      </p>

      <SetUpDialog
        open={open}
        app={app}
        address={address}
        onPick={pick}
        onClose={() => {
          setOpen(false);
        }}
      />
    </div>
  );
}
