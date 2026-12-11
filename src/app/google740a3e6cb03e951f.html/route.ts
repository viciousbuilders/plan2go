/**
 * Google Search Console's proof that the site is ours: the file it gave, at
 * the address it asked for, word for word. Removing it takes the proof away.
 *
 * Answered from here rather than from a folder of static files, which the
 * project does not have. Built once, as a file is, so nothing runs when it is
 * asked for and there is nothing to count it against.
 */
export const dynamic = "force-static";

export function GET(): Response {
  return new Response("google-site-verification: google740a3e6cb03e951f.html", {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
