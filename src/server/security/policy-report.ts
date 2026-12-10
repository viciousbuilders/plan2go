import { z } from "zod";

/** What a browser sends when a page did something the security policy has no room for. */
const reportSchema = z.object({
  "csp-report": z.object({
    "effective-directive": z.string().max(100).optional(),
    "violated-directive": z.string().max(400).optional(),
    "blocked-uri": z.string().max(4000).optional(),
    "source-file": z.string().max(4000).optional(),
  }),
});

/** What reports as itself rather than as an address: "inline", "eval", "data". */
const WORD = /^[a-z-]{1,24}$/;

/** A browser extension's own doing, on its reader's own pages, which is no business of the policy. */
const EXTENSION = /^[a-z-]*extension:/;

/**
 * A report as one short line, "img-src https://example.com", or null for one
 * that is not worth keeping: unreadable, or about a browser extension.
 *
 * Only the host of what was blocked, and nothing of the page it was on. A
 * browser reports the page's whole address, and an editor's page is addressed
 * by the key that edits the trip.
 */
export function policyReport(body: unknown): string | null {
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return null;
  }
  const report = parsed.data["csp-report"];
  const directive = (report["effective-directive"] ?? report["violated-directive"] ?? "")
    .split(" ")[0]
    ?.toLowerCase();
  const blocked = report["blocked-uri"] ?? "";
  if (
    directive === undefined ||
    !WORD.test(directive) ||
    EXTENSION.test(blocked) ||
    EXTENSION.test(report["source-file"] ?? "")
  ) {
    return null;
  }
  if (WORD.test(blocked)) {
    return `${directive} ${blocked}`;
  }
  return URL.canParse(blocked) ? `${directive} ${new URL(blocked).origin}` : null;
}
