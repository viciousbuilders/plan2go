import { describe, expect, it } from "vitest";
import { editLinkEmail } from "./edit-link-email";

const LINKS = {
  editUrl: "https://plan2go.example/t/amber-quay-4k7n2q9mrv/edit/qAwukiQzUlFSqAwukiQzUlFSqAwukiQzUlFS",
  viewUrl: "https://plan2go.example/t/amber-quay-4k7n2q9mrv",
};

describe("editLinkEmail", () => {
  it("names the trip in the subject and the opening", () => {
    const email = editLinkEmail({ title: "Hanoi with the kids", ...LINKS });

    expect(email.subject).toBe("Your editing link for Hanoi with the kids");
    expect(email.text).toContain('your plan2go trip "Hanoi with the kids"');
  });

  it("carries the editing link first and the read only link after it", () => {
    const lines = editLinkEmail({ title: "Hanoi", ...LINKS }).text.split("\n");

    expect(lines.indexOf(LINKS.editUrl)).toBeGreaterThan(-1);
    expect(lines.indexOf(LINKS.viewUrl)).toBeGreaterThan(lines.indexOf(LINKS.editUrl));
  });

  it("says the address is not kept", () => {
    expect(editLinkEmail({ title: "Hanoi", ...LINKS }).text).toContain("is not kept");
  });

  it("keeps a name with marks of its own as text in the page", () => {
    const { html, subject } = editLinkEmail({ title: '<b>Mum & Dad\'s</b> "trip"', ...LINKS });

    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;b&gt;Mum &amp; Dad&#39;s&lt;/b&gt; &quot;trip&quot;");
    expect(subject).toBe('Your editing link for <b>Mum & Dad\'s</b> "trip"');
  });

  it("makes both links pressable in the page", () => {
    const { html } = editLinkEmail({ title: "Hanoi", ...LINKS });

    expect(html).toContain(`<a href="${LINKS.editUrl}"`);
    expect(html).toContain(`<a href="${LINKS.viewUrl}"`);
  });

  it("puts a name typed over several lines on one line of the subject", () => {
    expect(editLinkEmail({ title: "Hanoi\r\nBcc: someone", ...LINKS }).subject).toBe(
      "Your editing link for Hanoi Bcc: someone",
    );
  });
});
