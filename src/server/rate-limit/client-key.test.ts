import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { clientKeyFor } from "./client-key";

describe("clientKeyFor", () => {
  it("is the same every time for one caller, and another for the next", () => {
    expect(clientKeyFor("203.0.113.7", "s")).toBe(clientKeyFor("203.0.113.7", "s"));
    expect(clientKeyFor("203.0.113.7", "s")).not.toBe(clientKeyFor("203.0.113.8", "s"));
  });

  it("cannot be worked out from the address alone", () => {
    const key = clientKeyFor("203.0.113.7", "s");

    expect(key).not.toBe(createHash("sha256").update("203.0.113.7").digest("hex"));
    expect(key).not.toBe(clientKeyFor("203.0.113.7", "another secret"));
    expect(key).not.toContain("203");
  });
});
