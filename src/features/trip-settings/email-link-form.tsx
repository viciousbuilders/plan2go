"use client";

import type { FormEvent } from "react";
import { useEffect, useId, useRef, useState } from "react";
import type { EmailLinkAnswer } from "@/server/email/email-edit-link";
import { ADDRESS_WRONG, NOT_SENT } from "@/server/email/email-words";
import { CheckIcon, MailIcon } from "@/ui/icons";

/**
 * A way to keep the link that can be pressed, in the accent, drawn as a leg's
 * Google Maps link is: bold at the body step, a step darker under the pointer,
 * its glyph before it. As tall as a pointer's least target on a desk and a
 * finger's on a phone.
 */
export const EMAIL_WAY =
  "flex min-h-6 items-center gap-2 self-start rounded-pill text-body/none font-semibold text-terracotta-700 hover:text-terracotta-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta max-lg:min-h-10";

/** Over the field, as "Editing link" is over its pill. */
const LABEL = "mt-1 text-small/none font-semibold text-ink";

/** The field and the button that sends share one sunken pill, as the link and its copy button do. */
const PILL = "mt-[5px] flex items-center gap-1 rounded-pill bg-paper-sunken py-[3px] pr-[3px] pl-3";

/**
 * The address, at 16px on a phone, under which a phone's browser zooms into a
 * field as it is pressed, and at the interface's own step on a desk.
 */
const FIELD =
  "min-w-0 flex-1 self-stretch bg-transparent text-small/none text-ink outline-none focus-visible:rounded-[4px] focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-terracotta max-lg:text-[16px]";

/** Sending is the one deed here, so it is the accent's solid pill. */
const SEND =
  "inline-flex h-8 shrink-0 items-center justify-center rounded-pill bg-terracotta px-4 text-small/none font-semibold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta max-lg:h-10 max-lg:px-5";

/** A look before asking the server, which checks properly: something, an @, something with a dot in it. */
const LOOKS_LIKE_AN_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step =
  | { readonly at: "closed" }
  | { readonly at: "open"; readonly said: string | null }
  | { readonly at: "sending" }
  | { readonly at: "sent"; readonly to: string };

interface EmailLinkFormProps {
  /** Sends the edit link to the address, on the server. */
  readonly onEmail: (address: string) => Promise<EmailLinkAnswer>;
}

/**
 * The edit link emailed by plan2go to an address typed for it, for whoever
 * reads their mail in a browser and has no mail app for a link to open. The
 * address goes to the server for this one email and is kept nowhere.
 *
 * Folded to its one line until it is pressed, so the panel is no taller for
 * those who copy the link instead; pressed, the field takes the focus. Once
 * sent it says where to, in the field's place, and takes the focus itself so
 * the keys are not left on a field that has gone. A refusal is said under the
 * field, which takes the focus back with what was typed still in it.
 */
export function EmailLinkForm({ onEmail }: EmailLinkFormProps) {
  const [step, setStep] = useState<Step>({ at: "closed" });
  const [address, setAddress] = useState("");
  const field = useRef<HTMLInputElement | null>(null);
  const sentLine = useRef<HTMLParagraphElement | null>(null);
  const fieldId = useId();
  const saidId = useId();

  useEffect(() => {
    if (step.at === "open") {
      field.current?.focus();
    } else if (step.at === "sent") {
      sentLine.current?.focus();
    }
  }, [step]);

  if (step.at === "closed") {
    return (
      <button
        type="button"
        onClick={() => {
          setStep({ at: "open", said: null });
        }}
        className={EMAIL_WAY}
      >
        <MailIcon size={16} strokeWidth={2.4} className="shrink-0" />
        Email it to yourself
      </button>
    );
  }

  if (step.at === "sent") {
    return (
      <p
        ref={sentLine}
        tabIndex={-1}
        className="flex items-start gap-2 py-[3px] text-body/[1.35] text-ink-muted outline-none"
      >
        <CheckIcon size={16} strokeWidth={2.6} className="mt-px shrink-0 text-sage-800" />
        <span>
          Sent to <span className="font-semibold break-all text-ink">{step.to}</span>. If it is
          not in your inbox in a few minutes, look in your spam folder.
        </span>
      </p>
    );
  }

  const sending = step.at === "sending";
  const said = step.at === "open" ? step.said : null;

  const send = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (sending) {
      return;
    }
    const typed = address.trim();
    if (!LOOKS_LIKE_AN_ADDRESS.test(typed)) {
      setStep({ at: "open", said: ADDRESS_WRONG });
      return;
    }
    setStep({ at: "sending" });
    const answer = await onEmail(typed).catch(
      (): EmailLinkAnswer => ({ status: "refused", message: NOT_SENT }),
    );
    setStep(answer.status === "sent" ? { at: "sent", to: typed } : { at: "open", said: answer.message });
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void send(event);
      }}
    >
      <label htmlFor={fieldId} className={LABEL}>
        Your email address
      </label>
      <div className={PILL}>
        <input
          ref={field}
          id={fieldId}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          value={address}
          readOnly={sending}
          onChange={(event) => {
            setAddress(event.target.value);
          }}
          aria-invalid={said === null ? undefined : true}
          aria-describedby={said === null ? undefined : saidId}
          className={FIELD}
        />
        <button type="submit" aria-busy={sending} className={SEND}>
          {sending ? "Sending" : "Send"}
        </button>
      </div>
      {said === null ? null : (
        <p id={saidId} role="alert" className="mt-2 text-meta/[1.4] text-terracotta-800">
          {said}
        </p>
      )}
    </form>
  );
}
