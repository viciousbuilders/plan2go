/**
 * The email that carries a trip's edit link to whoever asked for it: the same
 * words as plain text and as a page, the page's links pressable.
 */
export interface EditLinkEmail {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

interface Links {
  /** What the trip is called, "Untitled trip" until it is named. */
  readonly title: string;
  readonly editUrl: string;
  readonly viewUrl: string;
}

const ESCAPED: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Text that is to stay text in the page, a trip's name above all, which anyone can write. */
function escaped(text: string): string {
  return text.replace(/[&<>"']/g, (mark) => ESCAPED[mark] ?? mark);
}

/** The ink and the muted ink of the product, since an email may not be pure black either. */
const INK = "#2f2a25";
const MUTED = "#6f675f";

export function editLinkEmail({ title, editUrl, viewUrl }: Links): EditLinkEmail {
  // A name is one line in a subject, whatever was typed into it.
  const name = title.replace(/\s+/g, " ").trim();
  const opening = `Here is the editing link for your plan2go trip "${name}". There are no accounts on plan2go, so this link is the only way back in to change the trip. Keep this email.`;
  const warning =
    "Anyone with the editing link can change the trip. To show the trip to someone, send them the read only link instead:";
  const footer = "You asked plan2go to send this. Your email address was used to send it and is not kept.";

  const text = [opening, "", editUrl, "", warning, "", viewUrl, "", footer].join("\n");

  const paragraph = (words: string): string =>
    `<p style="margin:0 0 16px;font:15px/1.5 sans-serif;color:${INK}">${words}</p>`;
  const link = (url: string): string =>
    paragraph(`<a href="${escaped(url)}" style="color:#9a4a26;word-break:break-all">${escaped(url)}</a>`);
  const html = [
    "<!doctype html>",
    '<html><body style="margin:0;padding:24px">',
    paragraph(escaped(opening)),
    link(editUrl),
    paragraph(escaped(warning)),
    link(viewUrl),
    `<p style="margin:24px 0 0;font:13px/1.5 sans-serif;color:${MUTED}">${escaped(footer)}</p>`,
    "</body></html>",
  ].join("");

  return { subject: `Your editing link for ${name}`, text, html };
}
