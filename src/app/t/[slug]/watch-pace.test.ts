import { describe, expect, it } from "vitest";
import {
  ASLEEP_AFTER_MS,
  BUSY_EVERY_MS,
  BUSY_FOR_MS,
  nextAskIn,
  QUIET_EVERY_MS,
} from "./watch-pace";

describe("nextAskIn", () => {
  it("asks often while somebody is at the trip or it has just changed", () => {
    expect(nextAskIn(0)).toBe(BUSY_EVERY_MS);
    expect(nextAskIn(BUSY_FOR_MS - 1)).toBe(BUSY_EVERY_MS);
  });

  it("asks more slowly once nothing has happened for a while", () => {
    expect(nextAskIn(BUSY_FOR_MS)).toBe(QUIET_EVERY_MS);
    expect(nextAskIn(ASLEEP_AFTER_MS - 1)).toBe(QUIET_EVERY_MS);
  });

  it("stops asking once nobody has been there for long", () => {
    expect(nextAskIn(ASLEEP_AFTER_MS)).toBeNull();
    expect(nextAskIn(24 * 60 * 60 * 1000)).toBeNull();
  });

  it("asks often enough to see another's change within seconds, and never faster than a second", () => {
    expect(BUSY_EVERY_MS).toBeGreaterThanOrEqual(1000);
    expect(BUSY_EVERY_MS).toBeLessThanOrEqual(5000);
    expect(QUIET_EVERY_MS).toBeGreaterThan(BUSY_EVERY_MS);
  });
});
