import type { ReactNode } from "react";
import { ArrowUpRightIcon, BookIcon, ChatIcon, InfoIcon } from "@/ui/icons";
import { CopyBox } from "./copy-box";

/**
 * Every app the steps for connecting have a page for. Grok Build is still
 * "cursor", the name it had until it was renamed in November 2026, so an
 * address made before then with `?client=cursor` opens on its steps.
 */
export type AppId = "claude" | "chatgpt" | "other" | "claude-code" | "codex" | "cursor" | "vscode";

interface GuideProps {
  /** The deployment's MCP address, as it is copied. */
  readonly address: string;
}

export interface AppGuide {
  readonly id: AppId;
  /** The app's own name, as the row of apps says it. */
  readonly label: string;
  /** What the steps call the app: its name, or "your app" for the catch-all. */
  readonly called: string;
  /** Anything the app needs said first, its one-click link, and its steps. */
  readonly Guide: (props: GuideProps) => ReactNode;
  /** What is worth knowing once the steps are done, under them. */
  readonly notes: readonly string[];
  /**
   * The app maker's own page on adding a server, for when its screens have
   * moved on from these steps. Every app but the catch-all has one.
   */
  readonly help: { readonly name: string; readonly href: string } | null;
}

/*
 * The steps keep to three sizes: 14px for what to do, 13px for code and for
 * what is said beside the steps, and the dialog's own heading. A name on the
 * app's screen is the steps' size in semibold, so it stands out from the
 * words round it without a size of its own.
 */

/** A name on the app's own screen, set off so the reader can look for it there. */
function Ui({ children }: { readonly children: ReactNode }) {
  return <b className="font-semibold text-ink">{children}</b>;
}

/** A file's path, in the face and weight the code boxes are in. */
function Path({ children }: { readonly children: ReactNode }) {
  return <code className="font-mono text-[13px] font-medium">{children}</code>;
}

function StepList({ children }: { readonly children: ReactNode }) {
  return <ol className="flex flex-col gap-2.5">{children}</ol>;
}

/**
 * One step: its number, in the muted ink and right aligned in a narrow column
 * so the words of every step start on one line, then the words and anything
 * to copy under them. Left without a number it is an aside, such as "Or add
 * it yourself", and runs the width of the list.
 */
function Step({ n, children }: { readonly n?: number; readonly children: ReactNode }) {
  return (
    <li className="flex gap-2 text-[14px] leading-normal text-ink">
      {n === undefined ? null : (
        <span className="w-4 flex-none text-right text-ink-muted tabular-nums">{n}.</span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">{children}</div>
    </li>
  );
}

function Words({ children }: { readonly children: ReactNode }) {
  return <span className="text-pretty">{children}</span>;
}

/** What is said beside the steps rather than as one: small, muted, after an icon. */
const ASIDE = "flex items-start gap-2 text-[13px] leading-normal font-medium text-ink-muted";
const ASIDE_ICON = "mt-[3px] flex-none";

/**
 * A link that opens the app on its own offer to add plan2go: Claude's form
 * with plan2go filled in, or Grok Build's and VS Code's own prompts. In the
 * accent's tint, as the front page's Copy the message is, with the arrow that
 * says a link leaves this product for another. Claude's is a web page, opened
 * in a tab of its own so this page stays where it was; the others are an
 * app's own links, which open the app and no tab.
 */
function AddTo({
  app,
  href,
  newTab = false,
}: {
  readonly app: string;
  readonly href: string;
  readonly newTab?: boolean;
}) {
  return (
    <a
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      className="flex h-10 items-center gap-1.5 self-start rounded-pill bg-terracotta-200 px-5 text-[14px] leading-none font-semibold text-terracotta-800 hover:bg-terracotta-300 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
    >
      Add to {app}
      <ArrowUpRightIcon size={16} strokeWidth={2.75} />
    </a>
  );
}

/**
 * Claude's own link to its Add custom connector form with plan2go's name and
 * address filled in, for the reader to confirm there: the install link
 * Anthropic gives for a connector outside its directory, in "Directory
 * connectors vs custom connectors", checked 8 December 2026. A reader not
 * signed in is asked to sign in first and then sees the form. The address
 * goes in percent-encoded, as a query value.
 */
function claudeAddLink(address: string): string {
  const query = new URLSearchParams({
    modal: "add-custom-connector",
    connectorName: "plan2go",
    connectorUrl: address,
  });
  return `https://claude.ai/customize/connectors?${query.toString()}`;
}

/**
 * Claude, on the web or in the desktop app, which adds a server as a custom
 * connector and has it turned on chat by chat. Its install link opens the
 * form on the screen that comes last, with plan2go's name and address filled
 * in, sign-in detected as none, a note that a link filled it in, and Confirm
 * and add. By hand the form starts on the address, then Continue brings the
 * same screen, with Add at its foot and the address's domain for a name,
 * Vietbrosinaus MCP on the live site, not the name the server gives itself.
 * So each way ends in step 1 with its own buttons, and by hand the reader
 * names it plan2go, as the link does and as step 2 looks for. Added from the
 * link it is not connected until the reader selects Connect, where added by
 * hand it connects at once. All as Claude showed it on 8 December 2026.
 *
 * By hand it starts from Plugins in the sidebar, which was Customize, with
 * connectors on a page of their own, until November 2026: Claude's help page
 * "Manage plugins, skills, and connectors from one Plugins page" has it on
 * every plan for one person, and on Team and Enterprise, where only an Owner
 * adds a connector, in the weeks after. The chat's + menu moved with it: its
 * connectors are under Plugins there too, as Claude showed it on 9 December
 * 2026.
 *
 * Once added, every tool waits for the reader's approval each time Claude
 * reaches for it, until they allow it on the connector's Permissions tab,
 * which the first note says. The tab's way of allowing is a choice per group
 * of tools and per tool, drawn as marks, so the note says it in plain words.
 */
function ClaudeGuide({ address }: GuideProps) {
  return (
    <StepList>
      <Step n={1}>
        <Words>
          Open Claude’s form with plan2go filled in, select <Ui>Confirm and add</Ui>, then{" "}
          <Ui>Connect</Ui>:
        </Words>
        <AddTo app="Claude" href={claudeAddLink(address)} newTab />
        <Words>
          Or in Claude on the web or desktop, open <Ui>Plugins</Ui>, select <Ui>Add</Ui>, then{" "}
          <Ui>Add custom connector</Ui>, and paste this address:
        </Words>
        <CopyBox text={address} what="the address" />
        <Words>
          Select <Ui>Continue</Ui>, set <Ui>Name</Ui> to plan2go, then select <Ui>Add</Ui>.
        </Words>
      </Step>
      <Step n={2}>
        <Words>
          In a chat, select <Ui>+</Ui>, then <Ui>Plugins</Ui>, then <Ui>Connectors</Ui>, and turn
          plan2go on.
        </Words>
      </Step>
    </StepList>
  );
}

/**
 * ChatGPT on the web, which adds a server as a plugin of the reader's own,
 * from its Plugins page, on every plan, Free included, with no developer mode
 * to turn on first. OpenAI's help page "Connecting custom MCP servers in
 * ChatGPT" is written for its plans for workplaces and schools alone, where
 * an admin decides who may add one, which is the one note; it says nothing
 * of the plans for one person, so it is no reason to keep them out. The
 * steps of that page and of OpenAI's page for developers, checked 8 December
 * 2026. Neither names the form's choices for signing in, so the step says
 * which to choose in plain words rather than as a name on the screen.
 */
function ChatGptGuide({ address }: GuideProps) {
  return (
    <StepList>
      <Step n={1}>
        <Words>
          In ChatGPT on the web, open <Ui>Plugins</Ui>, select <Ui>+</Ui>, then{" "}
          <Ui>Add custom MCP server</Ui>.
        </Words>
      </Step>
      <Step n={2}>
        <Words>
          Name it plan2go, and under <Ui>Connection</Ui> paste this address:
        </Words>
        <CopyBox text={address} what="the address" />
      </Step>
      <Step n={3}>
        <Words>
          Choose no authentication, select <Ui>I understand and want to continue</Ui>, then{" "}
          <Ui>Create as a plugin</Ui>.
        </Words>
      </Step>
      <Step n={4}>
        <Words>
          Install the plugin. In a new chat, type <Ui>@</Ui> and choose plan2go.
        </Words>
      </Step>
    </StepList>
  );
}

/**
 * Any other app that speaks MCP: the address, which most take, or, for an
 * app that only runs servers on the reader's own computer, a bridge to it.
 */
function OtherGuide({ address }: GuideProps) {
  return (
    <StepList>
      <Step n={1}>
        <Words>In your app’s settings, add a custom connector or MCP server with this address:</Words>
        <CopyBox text={address} what="the address" />
      </Step>
      <Step n={2}>
        <Words>If it asks how to sign in, choose no authentication.</Words>
      </Step>
      <Step n={3}>
        <Words>
          If it only runs MCP servers on your computer, add this command instead. It needs
          Node.js.
        </Words>
        <CopyBox text={`npx -y mcp-remote ${address}`} what="the command" />
      </Step>
    </StepList>
  );
}

/**
 * Claude Code, which adds a server with a command in a terminal. Left to
 * itself the command adds it to the one folder it is run in, so it asks for
 * the reader's own scope, which every folder they open sees: Claude Code's
 * guide, checked 8 December 2026.
 */
function ClaudeCodeGuide({ address }: GuideProps) {
  return (
    <StepList>
      <Step n={1}>
        <Words>In a terminal, run:</Words>
        <CopyBox
          text={`claude mcp add --transport http --scope user plan2go ${address}`}
          what="the Claude Code command"
        />
      </Step>
      <Step n={2}>
        <Words>
          Start Claude Code. Typing <Ui>/mcp</Ui> shows whether plan2go is connected.
        </Words>
      </Step>
    </StepList>
  );
}

/**
 * Codex, which adds a server with a command in a terminal, to a setup that
 * the ChatGPT desktop app and Codex in a code editor read as well, and shows
 * the servers it has with /mcp: Codex's guide, which has moved to
 * learn.chatgpt.com, checked 8 December 2026.
 */
function CodexGuide({ address }: GuideProps) {
  return (
    <StepList>
      <Step n={1}>
        <Words>In a terminal, run:</Words>
        <CopyBox text={`codex mcp add plan2go --url ${address}`} what="the Codex command" />
      </Step>
      <Step n={2}>
        <Words>
          Start Codex. Typing <Ui>/mcp</Ui> shows whether plan2go is connected.
        </Words>
      </Step>
    </StepList>
  );
}

/**
 * Grok Build, the app called Cursor until November 2026, which opens on its
 * own offer to add a server from a link carrying the server's settings, or
 * takes them in its settings file. The rename kept both: the app still
 * answers Cursor's `cursor://anysphere.cursor-deeplink` links and still reads
 * `~/.cursor/mcp.json`, as Grok Build's guide says, checked 8 December 2026.
 * The link's settings are the file's for one server, in base64 and then made
 * safe for a link, as the app reads them.
 */
function GrokBuildGuide({ address }: GuideProps) {
  const settings = btoa(JSON.stringify({ url: address }));
  const link = `cursor://anysphere.cursor-deeplink/mcp/install?name=plan2go&config=${encodeURIComponent(settings)}`;
  const file = JSON.stringify({ mcpServers: { plan2go: { url: address } } }, null, 2);
  return (
    <>
      <AddTo app="Grok Build" href={link} />
      <StepList>
        <Step>
          <Words>
            Or add it to <Path>~/.cursor/mcp.json</Path>:
          </Words>
          <CopyBox text={file} what="the Grok Build settings" />
        </Step>
      </StepList>
    </>
  );
}

/**
 * VS Code, which opens on its own offer to add a server from a link carrying
 * its name and settings, or adds one from the Command Palette: its guide and
 * its guide for those who make servers, checked 8 December 2026. Copilot
 * Global is where Copilot keeps the servers it uses in every workspace.
 */
function VsCodeGuide({ address }: GuideProps) {
  const settings = JSON.stringify({ name: "plan2go", type: "http", url: address });
  const link = `vscode:mcp/install?${encodeURIComponent(settings)}`;
  return (
    <>
      <AddTo app="VS Code" href={link} />
      <StepList>
        <Step>
          <Words>Or add it yourself:</Words>
        </Step>
        <Step n={1}>
          <Words>
            Open the Command Palette and run <Ui>MCP: Add Server</Ui>.
          </Words>
        </Step>
        <Step n={2}>
          <Words>
            Choose <Ui>HTTP</Ui> and paste this address:
          </Words>
          <CopyBox text={address} what="the address" />
        </Step>
        <Step n={3}>
          <Words>
            Name it plan2go, then choose <Ui>Global</Ui>, and <Ui>Copilot Global</Ui> if it asks.
          </Words>
        </Step>
      </StepList>
    </>
  );
}

/**
 * One app's way of connecting, as the steps show it: its own steps, then the
 * one thing every app comes to once they are done, asking for the trip, of
 * the app by the name the reader knows it by, and last whatever is worth
 * knowing and where its maker keeps the latest steps. Asking is a line of the
 * steps' own size and weight after the app's chat mark in sage, as large as
 * the notes' marks, rather than a box of its own, so it reads as the last
 * thing to do and not as something else. Set heavier, it stood out from the
 * steps as larger than them.
 */
export function AppSteps({ guide, address }: { readonly guide: AppGuide; readonly address: string }) {
  const { Guide, called, notes, help } = guide;
  return (
    <div className="flex flex-col gap-4">
      <Guide address={address} />
      <p className="flex items-start gap-2 text-[14px] leading-normal text-pretty text-ink">
        <ChatIcon size={14} strokeWidth={2.75} className="mt-[3.5px] flex-none text-sage-700" />
        <span>Then ask {called} in your own words to create the trip for you.</span>
      </p>
      {notes.length === 0 && help === null ? null : (
        <div className="flex flex-col gap-1.5">
          {notes.map((note) => (
            <p key={note} className={ASIDE}>
              <InfoIcon size={14} strokeWidth={2.75} className={ASIDE_ICON} />
              <span>{note}</span>
            </p>
          ))}
          {help === null ? null : (
            <p className={ASIDE}>
              <BookIcon size={14} strokeWidth={2.75} className={ASIDE_ICON} />
              <span>
                Read more in{" "}
                <a
                  href={help.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-terracotta-800 underline underline-offset-[3px] hover:text-terracotta-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
                >
                  {help.name}
                </a>
                .
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Every app, in the one row the dialog shows them in: the chat apps most
 * people meet an assistant in, Claude first since every plan there can add
 * plan2go, then the coding tools, and last the catch-all for every other app.
 */
export const APP_GUIDES: readonly AppGuide[] = [
  {
    id: "claude",
    label: "Claude",
    called: "Claude",
    Guide: ClaudeGuide,
    notes: [
      "To stop Claude asking each time, open plan2go in Plugins, then Permissions, and allow its tools.",
      "On the Free plan, Claude allows one custom connector.",
      "On Team and Enterprise plans, only an Owner can add it.",
    ],
    help: {
      name: "Claude's guide",
      href: "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
    },
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    called: "ChatGPT",
    Guide: ChatGptGuide,
    notes: ["On Business, Enterprise and Edu plans, an admin decides who can add it."],
    help: {
      name: "OpenAI's guide",
      href: "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
    },
  },
  {
    id: "claude-code",
    label: "Claude Code",
    called: "Claude Code",
    Guide: ClaudeCodeGuide,
    notes: [],
    help: { name: "the Claude Code guide", href: "https://code.claude.com/docs/en/mcp" },
  },
  {
    id: "codex",
    label: "Codex",
    called: "Codex",
    Guide: CodexGuide,
    notes: ["The ChatGPT desktop app and Codex in your code editor share this setup."],
    help: { name: "the Codex guide", href: "https://learn.chatgpt.com/docs/extend/mcp" },
  },
  {
    id: "cursor",
    label: "Grok Build",
    called: "Grok Build",
    Guide: GrokBuildGuide,
    notes: ["Cursor is now called Grok Build."],
    help: { name: "the Grok Build guide", href: "https://docs.grok.com/build/agents-window/mcp" },
  },
  {
    id: "vscode",
    label: "VS Code",
    called: "VS Code",
    Guide: VsCodeGuide,
    notes: [],
    help: {
      name: "the VS Code guide",
      href: "https://code.visualstudio.com/docs/agent-customization/mcp-servers",
    },
  },
  { id: "other", label: "Other apps", called: "your app", Guide: OtherGuide, notes: [], help: null },
];
