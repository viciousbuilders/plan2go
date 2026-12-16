import { describe, expect, it } from "vitest";
import { bookmarkKeys, emailToSelfHref } from "./keep-link-text";

const LINKS = {
  editUrl: "https://plan2go.example/t/amber-quay-4k7n2q9mrv/edit/qAwukiQzUlFSqAwukiQzUlFSqAwukiQzUlFS",
  viewUrl: "https://plan2go.example/t/amber-quay-4k7n2q9mrv",
};

/** The subject and the body as the mail app will read them. */
function opened(href: string): { to: string; subject: string | null; body: string | null } {
  const [to = "", query = ""] = href.replace(/^mailto:/, "").split("?");
  const fields = new URLSearchParams(query.replaceAll("+", "%2B"));
  return { to, subject: fields.get("subject"), body: fields.get("body") };
}

describe("emailToSelfHref", () => {
  it("leaves who it goes to for the traveller to fill in", () => {
    const href = emailToSelfHref({ title: "Hanoi with the kids", ...LINKS });

    expect(href.startsWith("mailto:?")).toBe(true);
    expect(opened(href).to).toBe("");
  });

  it("names the trip and carries both links, the editing one first", () => {
    const { subject, body } = opened(emailToSelfHref({ title: "Hanoi with the kids", ...LINKS }));

    expect(subject).toBe("Editing link for Hanoi with the kids");
    expect(body).toContain('your plan2go trip "Hanoi with the kids"');
    // Line by line: the read only link is the start of the editing link.
    const lines = body?.split("\r\n") ?? [];
    expect(lines.indexOf(LINKS.editUrl)).toBeGreaterThan(-1);
    expect(lines.indexOf(LINKS.viewUrl)).toBeGreaterThan(lines.indexOf(LINKS.editUrl));
  });

  it("ends each line as a mailto body must", () => {
    const { body } = opened(emailToSelfHref({ title: "Hanoi", ...LINKS }));

    expect(body?.split("\r\n")).toContain(LINKS.editUrl);
    expect(body?.replaceAll("\r\n", "")).not.toContain("\n");
  });

  it("keeps a name with the address's own marks in it whole", () => {
    const title = "Mum & Dad's #1 trip? 100% fun+sun";
    const href = emailToSelfHref({ title, ...LINKS });

    expect(opened(href).subject).toBe(`Editing link for ${title}`);
    expect(href.match(/&/g)).toHaveLength(1);
    expect(href).not.toContain("#");
  });
});

describe("bookmarkKeys", () => {
  it("is Command and D on an Apple keyboard", () => {
    expect(
      bookmarkKeys(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36",
      ),
    ).toBe("⌘D");
    expect(
      bookmarkKeys(
        "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("⌘D");
  });

  it("is Control and D on any other", () => {
    expect(
      bookmarkKeys(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36",
      ),
    ).toBe("Ctrl+D");
    expect(bookmarkKeys("Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0")).toBe(
      "Ctrl+D",
    );
  });
});
