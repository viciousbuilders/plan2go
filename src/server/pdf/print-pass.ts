import { createHmac, timingSafeEqual } from "node:crypto";
import { MILLIS_PER_SECOND } from "@/core/time/minutes";

/**
 * How long a pass is good for, in seconds: as long as the export that makes one
 * may run (maxDuration in src/app/api/export), so it lasts until its sheets
 * are printed and is no use to anybody after.
 */
export const PASS_SECONDS = 60;

/** What a pass is for: one trip's sheets, as one export asked for them. */
export interface PassFor {
  readonly slug: string;
  /** The export as its address spells it out, so another choice of days is another pass. */
  readonly query: string;
}

/** The signature over what a pass is for and when it runs out, which only this deployment can make. */
function signature({ slug, query }: PassFor, until: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(JSON.stringify(["print", until, slug, query]), "utf8")
    .digest("hex");
}

/**
 * A pass to the sheets of one export, as "<when it runs out>.<signature>".
 *
 * The sheets are a page like any other, at an address anybody can work out,
 * and every map on them is paid for as the page is drawn. The export counts
 * what it draws before it draws it, so the page opens for the export's own
 * browser and for nobody else, and what says which is which is this: made
 * with a secret the server has, and carried in the address the browser is
 * sent to.
 */
export function printPass(sheets: PassFor, secret: string, now: Date): string {
  const until = String(Math.ceil(now.getTime() / MILLIS_PER_SECOND) + PASS_SECONDS);
  return `${until}.${signature(sheets, until, secret)}`;
}

/** Whether a pass is one of ours, for exactly these sheets, and has not run out. */
export function passOpens(pass: string, sheets: PassFor, secret: string, now: Date): boolean {
  const [until = "", signed = ""] = pass.split(".");
  const ours = Buffer.from(signature(sheets, until, secret), "utf8");
  const presented = Buffer.from(signed, "utf8");
  // The moment is read only once the signature has vouched for it.
  return (
    presented.length === ours.length &&
    timingSafeEqual(presented, ours) &&
    Number(until) * MILLIS_PER_SECOND >= now.getTime()
  );
}
