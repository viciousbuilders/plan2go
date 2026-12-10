import { describe, expect, it } from "vitest";
import { policyReport } from "./policy-report";

function report(over: Record<string, unknown>): unknown {
  return {
    "csp-report": {
      "document-uri": "https://plan2go.example/t/amber-quay-4k7n2q9mrv/edit/qAwukiQzUlFS",
      "effective-directive": "img-src",
      "blocked-uri": "https://tiles.example.com/a/b.png?key=secret",
      ...over,
    },
  };
}

describe("policyReport", () => {
  it("says what was blocked by its host, and nothing of the page it was on", () => {
    const line = policyReport(report({}));

    expect(line).toBe("img-src https://tiles.example.com");
    expect(line).not.toContain("edit");
    expect(line).not.toContain("secret");
  });

  it("keeps what has no address, a script written in the page or run from text", () => {
    expect(policyReport(report({ "effective-directive": "script-src", "blocked-uri": "eval" }))).toBe(
      "script-src eval",
    );
  });

  it("reads the directive from a browser that only names the whole rule", () => {
    expect(
      policyReport(
        report({ "effective-directive": undefined, "violated-directive": "font-src 'self' https:" }),
      ),
    ).toBe("font-src https://tiles.example.com");
  });

  it("leaves out browser extensions, which are the reader's and not ours", () => {
    expect(policyReport(report({ "blocked-uri": "chrome-extension://abc/x.js" }))).toBeNull();
    expect(policyReport(report({ "source-file": "moz-extension://abc/x.js" }))).toBeNull();
  });

  it("makes nothing of a body that is no report, or that writes its own line", () => {
    expect(policyReport(null)).toBeNull();
    expect(policyReport({ "csp-report": "img-src" })).toBeNull();
    expect(policyReport(report({ "effective-directive": "@everyone look" }))).toBeNull();
    expect(policyReport(report({ "blocked-uri": "not an address\nat all" }))).toBeNull();
  });
});
