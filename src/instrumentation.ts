import type { Instrumentation } from "next";

/**
 * An error nothing caught, in a page, a save or a route. Next has put it in
 * the function log already; this tells whoever runs the site.
 *
 * Named by the file it happened in, "/t/[slug]/edit/[key]", and never by the
 * address asked for, which for an editor is the editing link itself.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  const { sendAlert } = await import("@/server/alerts/send-alert");
  await sendAlert(`Something nothing caught failed in ${context.routePath}`, error);
};
