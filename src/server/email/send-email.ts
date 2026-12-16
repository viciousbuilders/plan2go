import { z } from "zod";

/** Resend's address for sending one email. */
const RESEND_EMAILS = "https://api.resend.com/emails";

/** Somebody waiting on a button is not kept waiting longer than this. */
const GIVE_UP_AFTER_MS = 10_000;

export interface Email {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

/** What sending needs, from the deployment's own settings. */
export interface EmailSettings {
  readonly apiKey: string;
  /** Who it is from, as "plan2go <links@example.com>", on a domain Resend has verified. */
  readonly from: string;
}

export type EmailSent =
  | { readonly status: "sent" }
  /** Resend's own limits, its free plan's hundred a day among them. */
  | { readonly status: "busy" }
  /** Why, in words with no address in them, for the alert. */
  | { readonly status: "failed"; readonly reason: string };

const sentSchema = z.object({ id: z.string() });
const refusedSchema = z.object({ name: z.string().optional() });

/**
 * The settings, or null where emailing is not switched on: RESEND_API_KEY and
 * EMAIL_FROM, both, in the deployment's environment.
 */
export function emailSettings(
  env: Readonly<Record<string, string | undefined>> = process.env,
): EmailSettings | null {
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const from = env.EMAIL_FROM?.trim() ?? "";
  return apiKey === "" || from === "" ? null : { apiKey, from };
}

/**
 * Sends one email through Resend, said as data rather than thrown. The
 * address goes to Resend and nowhere else: not into a table, a log or an
 * alert, so a reason is only ever Resend's name for what went wrong, never
 * its message, which can repeat the address it was sent to.
 */
export async function sendEmail(
  email: Email,
  settings: EmailSettings,
  send: typeof fetch = fetch,
): Promise<EmailSent> {
  let response: Response;
  try {
    response = await send(RESEND_EMAILS, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: settings.from,
        to: [email.to],
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
      signal: AbortSignal.timeout(GIVE_UP_AFTER_MS),
    });
  } catch (cause) {
    return { status: "failed", reason: `Resend could not be reached (${cause instanceof Error ? cause.name : "unknown"})` };
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) {
    return sentSchema.safeParse(body).success
      ? { status: "sent" }
      : { status: "failed", reason: "Resend answered with something that was not a sent email" };
  }
  if (response.status === 429) {
    return { status: "busy" };
  }
  const refused = refusedSchema.safeParse(body);
  const name = refused.success ? (refused.data.name ?? "") : "";
  return { status: "failed", reason: `Resend refused it: ${String(response.status)} ${name}`.trim() };
}
