// Holds the Markdown files about to be committed to the line limits in
// doc-limits.json, beside this file. Git runs it before every commit, through
// .claude/git-hooks/pre-commit. The limits are read as they are staged, so they
// count from the commit that adds or changes them.
//
// A file staged longer than its limit is refused. The one exception is a file
// that was over its limit already: it can still be edited, as long as the commit
// does not make it longer, so it only ever shrinks toward its limit.
//
// Patterns are read as the docs-refresh skill reads them: ** for any folders,
// * and ? within one name, {a,b} for plain alternatives, and a pattern with no
// slash for that name in any folder. A file's limit is the first rule it
// matches, and a file that matches none has no limit.

import { execFileSync } from "node:child_process";

const LIMITS = ".claude/doc-limits.json";
const number = new Intl.NumberFormat("en-US");

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
}

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function globToRegExp(glob) {
  let pattern = glob.trim();
  if (pattern.startsWith("/")) pattern = pattern.slice(1);
  while (pattern.startsWith("./")) pattern = pattern.slice(2);
  let body = "";
  let at = 0;
  while (at < pattern.length) {
    const char = pattern[at];
    const close = char === "{" ? pattern.indexOf("}", at) : char === "[" ? pattern.indexOf("]", at) : -1;
    if (pattern.startsWith("**/", at)) {
      body += "(?:.*/)?";
      at += 3;
    } else if (pattern.startsWith("**", at)) {
      body += ".*";
      at += 2;
    } else if (char === "*") {
      body += "[^/]*";
      at += 1;
    } else if (char === "?") {
      body += "[^/]";
      at += 1;
    } else if (char === "{" && close !== -1) {
      body += "(?:" + pattern.slice(at + 1, close).split(",").map(escape).join("|") + ")";
      at = close + 1;
    } else if (char === "[" && close !== -1) {
      body += pattern.slice(at, close + 1);
      at = close + 1;
    } else {
      body += escape(char);
      at += 1;
    }
  }
  return new RegExp("^" + (pattern.includes("/") ? "" : "(?:.*/)?") + body + "$");
}

/** Lines as an editor numbers them: a last line with no newline after it still counts. */
function lineCount(text) {
  if (text === "") return 0;
  const breaks = text.split("\n").length - 1;
  return text.endsWith("\n") ? breaks : breaks + 1;
}

function readLimits() {
  if (git("ls-files", "--cached", "--", LIMITS).trim() === "") return [];
  const { limits } = JSON.parse(git("cat-file", "blob", `:${LIMITS}`));
  if (!Array.isArray(limits)) throw new Error('it has no "limits" list');
  return limits.map((limit, index) => {
    const files = typeof limit?.files === "string" ? [limit.files] : limit?.files;
    if (!Array.isArray(files) || files.length === 0 || !files.every((file) => typeof file === "string")) {
      throw new Error(`limit ${index + 1} has no "files" patterns`);
    }
    if (!Number.isInteger(limit.lines) || limit.lines < 1) {
      throw new Error(`limit ${index + 1} has no whole number of "lines"`);
    }
    const why = typeof limit.why === "string" ? limit.why : "";
    return { patterns: files.map(globToRegExp), lines: limit.lines, why };
  });
}

/** What is staged: each file added, changed or renamed, with the path it had at HEAD, if any. */
function staged() {
  const fields = git("diff", "--cached", "--name-status", "-z", "-M", "--diff-filter=ACMR").split("\0");
  const entries = [];
  let at = 0;
  while (at < fields.length && fields[at] !== "") {
    const status = fields[at];
    if (status.startsWith("R") || status.startsWith("C")) {
      entries.push({ path: fields[at + 2], was: status.startsWith("R") ? fields[at + 1] : null });
      at += 3;
    } else {
      entries.push({ path: fields[at + 1], was: status === "M" ? fields[at + 1] : null });
      at += 2;
    }
  }
  return entries;
}

process.chdir(git("rev-parse", "--show-toplevel").trim());
let limits;
try {
  limits = readLimits();
} catch (error) {
  console.error(`The commit was refused, because ${LIMITS} could not be read: ${error.message}. Fix the file, then commit again.`);
  process.exit(1);
}

const refused = [];
for (const { path, was } of staged()) {
  const limit = limits.find(({ patterns }) => patterns.some((pattern) => pattern.test(path)));
  if (limit === undefined) continue;
  const lines = lineCount(git("cat-file", "blob", `:${path}`));
  if (lines <= limit.lines) continue;
  const before = was === null ? null : lineCount(git("cat-file", "blob", `HEAD:${was}`));
  const over = `its limit of ${number.format(limit.lines)}`;
  if (before !== null && before > limit.lines && lines <= before) {
    console.error(
      `${path} is ${number.format(lines)} lines, over ${over}. This commit does not make it longer, so it goes through. Split it into parts it links to when you can.`,
    );
  } else if (before !== null && before > limit.lines) {
    refused.push(
      `${path} would be ${number.format(lines)} lines, ${number.format(lines - before)} more than now. It is over ${over} already, and a file over its limit can be edited but not made longer.`,
    );
  } else {
    refused.push(`${path} would be ${number.format(lines)} lines, over ${over}. ${limit.why}`.trim());
  }
}

if (refused.length > 0) {
  const files = refused.length === 1 ? "a Markdown file" : `${refused.length} Markdown files`;
  console.error(
    [
      `The commit was refused, because ${files} would be over the line limit.`,
      ...refused.map((line) => `  ${line}`),
      `Move a section to a file of its own and link to it, or shorten the file, then commit again. The limits are in ${LIMITS}.`,
    ].join("\n"),
  );
  process.exitCode = 1;
}
