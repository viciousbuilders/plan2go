"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { reportFailure } from "@/app/report-failure";
import type { EmailLinkAnswer } from "@/server/email/email-edit-link";
import { ADDRESS_WRONG } from "@/server/email/email-words";
import {
  EMAIL_OFF,
  EMAIL_POLICY,
  EMAIL_ROUTE,
  TRIP_EMAIL_POLICY,
  TRIP_EMAIL_ROUTE,
  emailEditLink,
  tooManyFromHere,
} from "@/server/email/email-edit-link";
import { emailSettings, sendEmail } from "@/server/email/send-email";
import { EDIT_KEY_PATTERN } from "@/server/ownership/edit-key";
import { ownOrigin } from "@/server/pdf/own-origin";
import { consumeLimitFor, consumeRateLimit } from "@/server/rate-limit/ip-rate-limit";
import { prismaTripRepository } from "@/server/repositories/prisma-trip-repository";

const emailSchema = z.object({
  slug: z.string().min(1).max(80),
  editKey: z.string().regex(EDIT_KEY_PATTERN),
  address: z.email().max(254),
});

/**
 * Sends the trip's edit link to the address typed for it, from the panel that
 * says to keep the link. The address is used for this one email: it is not
 * written to the database, the log or an alert.
 *
 * Counted against the connection before anything is read, as every public
 * route is, and against the trip once its key is known to be right.
 */
export async function emailLinkAction(input: unknown): Promise<EmailLinkAnswer> {
  const settings = emailSettings();
  if (settings === null) {
    return { status: "refused", message: EMAIL_OFF };
  }

  const asked = await headers();
  const limit = await consumeRateLimit(EMAIL_ROUTE, asked, EMAIL_POLICY);
  if (!limit.allowed) {
    return { status: "refused", message: tooManyFromHere(limit.retryAfterSeconds) };
  }

  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) {
    const atAddress = parsed.error.issues.some((issue) => issue.path[0] === "address");
    return {
      status: "refused",
      message: atAddress ? ADDRESS_WRONG : "This trip could not be read. Reload the page.",
    };
  }

  const askedAt = `${asked.get("x-forwarded-proto") ?? "http"}://${asked.get("host") ?? "localhost"}`;
  const result = await emailEditLink(parsed.data, {
    repository: prismaTripRepository,
    origin: ownOrigin(process.env, askedAt),
    tripBudget: (slug) => consumeLimitFor(`trip ${slug}`, TRIP_EMAIL_ROUTE, TRIP_EMAIL_POLICY),
    send: (email) => sendEmail(email, settings),
  });

  if (result.status === "failed") {
    // The same words each time, so it is told once an hour, and no address in them.
    reportFailure("Emailing an editing link failed", new Error(result.reason));
    return { status: "refused", message: result.message };
  }
  return result;
}
