/** As much of an error as says what it was. The rest is in the function log. */
const LONGEST_REASON = 400;

/**
 * An error's words, less anything in them that opens something. An alert is
 * read in a chat app, which is no place for the link to somebody's trip, and
 * an editing link is the trip itself.
 */
export function withoutSecrets(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[database address]")
    .replace(/AIza[\w-]{10,}/g, "[key]")
    .replace(/\/t\/[^\s"'<>)]+/g, "/t/[trip]");
}

/**
 * What an alert says: what is failing, the reason it gave, and that no more
 * will be heard of it for an hour, so one message is not taken for one failure.
 * What is failing is in words of ours, and only the reason can hold anything.
 */
export function alertText(failing: string, cause: unknown): string {
  const reason = withoutSecrets(cause instanceof Error ? cause.message : String(cause))
    // A backtick would end the block the reason is quoted in.
    .replaceAll("`", "'")
    .trim()
    .slice(0, LONGEST_REASON);
  return [
    `**plan2go: ${failing}**`,
    ...(reason === "" ? [] : ["```", reason, "```"]),
    "The log has the rest. However often it happens, you are told once an hour.",
  ].join("\n");
}
