import { after } from "next/server";
import { sendAlert } from "@/server/alerts/send-alert";

/**
 * Something that failed and was answered for: kept in the function log, where
 * the reason can be read, and told to whoever runs the site once the reply has
 * gone, so nobody waits on a chat app to hear that their search did not work.
 *
 * `failing` is the same words every time for the same failure, because it is
 * what being told once an hour goes by.
 */
export function reportFailure(failing: string, cause: unknown): void {
  console.error(failing, cause);
  after(() => sendAlert(failing, cause));
}
