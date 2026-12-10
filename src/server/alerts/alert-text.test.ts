import { describe, expect, it } from "vitest";
import { alertText, withoutSecrets } from "./alert-text";

describe("withoutSecrets", () => {
  it("takes out the links that open a trip, the editing one above all", () => {
    expect(
      withoutSecrets(
        "Navigation timeout at https://plan2go.example/t/amber-quay-4k7n2q9mrv/print?days=1 and /t/amber-quay-4k7n2q9mrv/edit/qAwukiQzUlFS",
      ),
    ).toBe("Navigation timeout at https://plan2go.example/t/[trip] and /t/[trip]");
  });

  it("takes out the database's address and Google's keys", () => {
    expect(withoutSecrets("postgresql://owner:npg_pw@ep-cool.neon.tech/db refused")).toBe(
      "[database address] refused",
    );
    expect(withoutSecrets("key=AIzaSyA1234567890abcdefghij is not valid")).toBe(
      "key=[key] is not valid",
    );
  });
});

describe("alertText", () => {
  it("says what is failing and the reason it gave", () => {
    const text = alertText("PDF export failed", new Error("Waiting for the sheets timed out"));

    expect(text).toContain("plan2go: PDF export failed");
    expect(text).toContain("Waiting for the sheets timed out");
  });

  it("names the page it was in by its file, which opens nothing", () => {
    expect(alertText("Something nothing caught failed in /t/[slug]/edit/[key]", "x")).toContain(
      "failed in /t/[slug]/edit/[key]",
    );
  });

  it("stays one short block, whatever the error holds", () => {
    const text = alertText("Places search failed", new Error(`\`\`\`${"x".repeat(5000)}`));

    expect(text.length).toBeLessThan(700);
    expect(text.match(/```/g)).toHaveLength(2);
  });

  it("takes whatever was thrown, an error or not", () => {
    expect(alertText("Static map failed", "just words")).toContain("just words");
    expect(alertText("Static map failed", undefined)).toContain("undefined");
  });
});
