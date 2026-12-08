"use client";

import { useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@/ui/icons";
import type { AppId } from "./app-guides";
import { APP_GUIDES } from "./app-guides";
import { FIELD_LABEL } from "./field-styles";
import { SetUpDialog } from "./set-up-dialog";
import { useCopy } from "./use-copy";
import { useClientInAddress, useMcpAddress } from "./use-mcp-address";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/**
 * The other way to plan a trip: by asking an AI chat, which reaches plan2go
 * through the MCP server every deployment serves. Under the form, with no
 * card of its own, so it reads as the way round rather than the way in, and
 * said in words a reader who has never heard of MCP can follow: copy the
 * message, paste it into the chat, then say what trip they want.
 *
 * In from the card's edges as far as the fields inside it are, so its
 * heading stands under the city's label and its button is as wide as the
 * fields. The one button copies the message and says Copied for a moment
 * once it has. The message is not shown: cut short on a line it gave a
 * reader nothing but "MCP server", and drawn in a pill it looked like a
 * field to type in. The reader sees all of it in their chat as they paste
 * it, before they send it.
 *
 * The message carries the deployment's own MCP address and asks the AI to
 * add it if it can, which an agent that changes its own settings does, and
 * if not to give short steps for adding it as a custom connector, which is
 * all a chat app can do: none can add a connector from inside a chat. Asked
 * only to add it, as the message first did, a chat app's every answer began
 * with what it could not do. Then it asks the AI to ask the reader where and
 * when they are going, so the chat goes on into the trip. The address is
 * not at the end of a sentence, where an app can take the full stop into
 * the link.
 *
 * Where the browser keeps the clipboard from the page, the message is shown
 * under the button after all, selected, for the keyboard to copy.
 *
 * For an app that cannot change its own settings, "set it up manually"
 * opens the steps app by app, in a dialog over the page. Claude's link to
 * its own form with plan2go filled in is there, in Claude's steps, and only
 * there: given a button here as well, it took the message's place on the
 * page and was in two places at once. The steps open on the app chosen
 * last, kept in the page's address as `?client=`, so the same link brings
 * the reader back to the same app's steps.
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

      {/* In the accent's tint rather than the accent, so it reads as the
          second way in and Start planning as the first. On the scale of the
          small type round it rather than the form's: its words the
          heading's 14px, and 40px tall, under the form's controls. */}
      <button
        type="button"
        onClick={() => {
          void copy();
        }}
        className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-pill px-5 font-body text-[14px] leading-none font-semibold active:translate-y-px ${FOCUS} ${
          copied
            ? "bg-sage-200 text-sage-800"
            : "bg-terracotta-200 text-terracotta-800 hover:bg-terracotta-300"
        }`}
      >
        {copied ? (
          <CheckIcon size={16} strokeWidth={2.75} />
        ) : (
          <CopyIcon size={16} strokeWidth={2.75} />
        )}
        {copied ? "Copied" : "Copy the message"}
      </button>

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

      {/* "Or set it up manually." kept on one line, so the Or never stands
          at the end of one line with what it offers on the next. */}
      <p className="text-[13px] leading-normal text-pretty text-ink-muted">
        Paste it into your AI chat, then describe the trip you want.{" "}
        <span className="whitespace-nowrap">
          Or{" "}
          <button
            type="button"
            onClick={() => {
              setOpen(true);
            }}
            className={`font-bold text-terracotta-800 underline underline-offset-[3px] hover:text-terracotta-900 ${FOCUS}`}
          >
            set it up manually
          </button>
          .
        </span>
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
