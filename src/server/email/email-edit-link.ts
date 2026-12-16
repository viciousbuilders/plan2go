import { checkEditAccess } from "../ownership/edit-access";
import type { RateLimitDecision, RateLimitPolicy } from "../rate-limit/window";
import type { TripRepository } from "../repositories/trip-repository";
import { editLinkEmail } from "./edit-link-email";
import { NOT_SENT } from "./email-words";
import type { Email, EmailSent } from "./send-email";

/** What the connection's emails are counted under. */
export const EMAIL_ROUTE = "email-link";

/**
 * Emails one connection may ask for in an hour: a few goes at a mistyped
 * address, and nowhere near enough to write to strangers with.
 */
export const EMAIL_POLICY: RateLimitPolicy = { windowSeconds: 3600, maxRequests: 5 };

/** What one trip's emails are counted under, whoever asks for them. */
export const TRIP_EMAIL_ROUTE = "email-link-trip";

/** Emails one trip's link may be sent in a day, to whichever addresses. */
export const TRIP_EMAIL_POLICY: RateLimitPolicy = { windowSeconds: 86_400, maxRequests: 3 };

/** The answer the planner shows: sent, or why not and what to do instead. */
export type EmailLinkAnswer =
  | { readonly status: "sent" }
  | { readonly status: "refused"; readonly message: string };

/** The same, with a failure's reason kept back for the alert. */
export type EmailLinkResult =
  | EmailLinkAnswer
  | { readonly status: "failed"; readonly message: string; readonly reason: string };

export const EMAIL_OFF = "Emailing the link is not switched on here. Copy the link instead.";
const TRIP_UNREADABLE = "This trip's editing link could not be checked. Reload the page and try again.";
const TRIP_EMAILED_ENOUGH =
  "This trip's link has been emailed as often as it can be today. Copy the link instead, or try again tomorrow.";
const BUSY = "Emails cannot be sent just now. Copy the link instead, or try again later.";

/** Said when the connection has asked too often, with how long to wait. */
export function tooManyFromHere(retryAfterSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Too many emails from this connection. Wait ${String(minutes)} ${minutes === 1 ? "minute" : "minutes"} and try again, or copy the link instead.`;
}

export interface EmailLinkRequest {
  readonly slug: string;
  /** The key out of the edit link, which is what is being sent. */
  readonly editKey: string;
  /** Already checked to be an address. Used for this one email and kept nowhere. */
  readonly address: string;
}

export interface EmailLinkNeeds {
  readonly repository: TripRepository;
  /** Where this deployment answers, from its own settings, never from the request. */
  readonly origin: string;
  /** Counts one more email for the trip, and says whether it may go. */
  readonly tripBudget: (slug: string) => Promise<RateLimitDecision>;
  readonly send: (email: Email) => Promise<EmailSent>;
}

/**
 * Emails a trip's edit link to whoever holding it asks for it, so a link
 * nobody saved is not a trip nobody can change again.
 *
 * Only for someone holding the key: it is checked before anything else, and a
 * trip that is not there and a key that is wrong get the same sentence, as
 * every change does. The links in the email are built on this deployment's
 * own address, so nobody can have plan2go send a link to anywhere else.
 */
export async function emailEditLink(
  { slug, editKey, address }: EmailLinkRequest,
  { repository, origin, tripBudget, send }: EmailLinkNeeds,
): Promise<EmailLinkResult> {
  const access = await checkEditAccess({ slug, presentedKey: editKey, repository });
  if (access.status !== "granted") {
    return { status: "refused", message: TRIP_UNREADABLE };
  }

  // Counted only for a key that was right, so a stranger's tries cannot spend it.
  const budget = await tripBudget(slug);
  if (!budget.allowed) {
    return { status: "refused", message: TRIP_EMAILED_ENOUGH };
  }

  const trip = await repository.findBySlug(slug);
  if (trip === null) {
    return { status: "refused", message: TRIP_UNREADABLE };
  }

  const viewUrl = `${origin}/t/${slug}`;
  const editUrl = `${viewUrl}/edit/${editKey}`;
  const sent = await send({ to: address, ...editLinkEmail({ title: trip.title, editUrl, viewUrl }) });
  switch (sent.status) {
    case "sent":
      return { status: "sent" };
    case "busy":
      return { status: "refused", message: BUSY };
    case "failed":
      return { status: "failed", message: NOT_SENT, reason: sent.reason };
  }
}
