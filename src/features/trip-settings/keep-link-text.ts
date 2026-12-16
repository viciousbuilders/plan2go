/**
 * The words that go with keeping a new trip's edit link, apart from the panel
 * that shows them, so they can be checked without a browser.
 */

interface EmailToSelf {
  /** What the trip is called, "Untitled trip" until it is named. */
  readonly title: string;
  readonly editUrl: string;
  readonly viewUrl: string;
}

/**
 * A new message in the traveller's own mail app, the edit link in it and
 * nobody to send it to filled in: they send it to themselves, and plan2go
 * never learns where. The read only link goes with it, so the message is also
 * where they find the one to hand to everyone else. A mailto body's lines end
 * in a carriage return and a line feed.
 */
export function emailToSelfHref({ title, editUrl, viewUrl }: EmailToSelf): string {
  const subject = `Editing link for ${title}`;
  const body = [
    `This is the link that changes your plan2go trip "${title}". There are no accounts, so it is the only way back in to edit it. Keep this email.`,
    "",
    editUrl,
    "",
    "Anyone with that link can change the trip. To show the trip to someone, send them the read only link:",
    "",
    viewUrl,
  ].join("\r\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * The keys that bookmark the page, as the keyboard in front of the reader
 * names them: Command and D on an Apple keyboard, Control and D on any other.
 */
export function bookmarkKeys(userAgent: string): string {
  return /Macintosh|Mac OS X|iPhone|iPad|iPod/.test(userAgent) ? "⌘D" : "Ctrl+D";
}
