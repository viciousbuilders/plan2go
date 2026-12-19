import { describe, expect, it } from "vitest";
import { PASS_SECONDS, passOpens, printPass } from "./print-pass";

const SHEETS = { slug: "amber-quay-4k7n2q9mrv", query: "days=d1%2Cd2&cover=0&map=1" };
const SECRET = "a secret the deployment has";
const NOW = new Date("2026-12-19T05:00:00.250Z");

function later(seconds: number): Date {
  return new Date(NOW.getTime() + seconds * 1000);
}

describe("passOpens", () => {
  it("opens the sheets the pass was made for, for as long as an export may run", () => {
    const pass = printPass(SHEETS, SECRET, NOW);

    expect(passOpens(pass, SHEETS, SECRET, NOW)).toBe(true);
    expect(passOpens(pass, SHEETS, SECRET, later(PASS_SECONDS))).toBe(true);
  });

  it("has run out soon after", () => {
    const pass = printPass(SHEETS, SECRET, NOW);

    expect(passOpens(pass, SHEETS, SECRET, later(PASS_SECONDS + 2))).toBe(false);
  });

  it("opens no other trip, and no other choice of days", () => {
    const pass = printPass(SHEETS, SECRET, NOW);

    expect(passOpens(pass, { ...SHEETS, slug: "olive-jetty-0000000000" }, SECRET, NOW)).toBe(false);
    expect(
      passOpens(pass, { ...SHEETS, query: "days=d1%2Cd2%2Cd3&cover=0&map=1" }, SECRET, NOW),
    ).toBe(false);
  });

  it("cannot be made to last longer by writing a later moment on it", () => {
    const [until = "", signed = ""] = printPass(SHEETS, SECRET, NOW).split(".");
    const stretched = `${String(Number(until) + 3600)}.${signed}`;

    expect(passOpens(stretched, SHEETS, SECRET, later(PASS_SECONDS + 2))).toBe(false);
    expect(passOpens(stretched, SHEETS, SECRET, NOW)).toBe(false);
  });

  it("cannot be made without the secret", () => {
    expect(passOpens(printPass(SHEETS, "a guess", NOW), SHEETS, SECRET, NOW)).toBe(false);
  });

  it("turns away anything that is not a pass", () => {
    for (const rubbish of ["", ".", "1", "9999999999.", `9999999999.${"0".repeat(64)}`, "é.é"]) {
      expect(passOpens(rubbish, SHEETS, SECRET, NOW), rubbish).toBe(false);
    }
  });
});
