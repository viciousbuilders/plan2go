"use client";

import { LinkIcon } from "@/ui/icons";
import { MENU_ITEM } from "@/ui/menu";
import { LinkPill, useCopying } from "./link-pill";
import { SheetRow } from "./sheet-row";
import { MenuPageRow } from "./trip-menu";

/**
 * Which link, over its pill: the interface's own tier, in bold, as a label
 * over a value. Five between a label and the control it names, because the
 * two are one thing; ten between one block and the next.
 */
const LABEL = "mt-[10px] text-small/none font-semibold text-ink";

type Which = "view" | "edit";

interface ShareLinksProps {
  readonly slug: string;
  /** Only someone already editing is offered this, so there is always a key. */
  readonly editKey: string;
}

/**
 * The two links a trip has, side by side, so the difference between them is
 * read before either is sent to anyone.
 *
 * There is no cookie behind editing any more: the key in the edit link is the
 * whole of it. That makes handing out the right link the only thing standing
 * between a travelling companion who reads the plan and one who rewrites it,
 * which is why both are shown here, each under its own name, rather than one
 * being quietly copied.
 */
function SharePage({ slug, editKey }: ShareLinksProps) {
  const { copied, failed, copy } = useCopying<Which>();

  /**
   * Where the page is served from is only knowable in the browser, and this
   * is only ever rendered there, once the page is asked for, so the links are
   * never built from a guess.
   */
  const origin = window.location.origin;
  const viewUrl = `${origin}/t/${slug}`;
  const editUrl = `${viewUrl}/edit/${editKey}`;

  return (
    <>
      <p className={LABEL}>Read only</p>
      <LinkPill
        label="Read only link"
        url={viewUrl}
        copied={copied === "view"}
        onCopy={() => {
          copy("view", viewUrl);
        }}
      />

      <p className={LABEL}>Editing</p>
      <LinkPill
        label="Editing link"
        url={editUrl}
        copied={copied === "edit"}
        onCopy={() => {
          copy("edit", editUrl);
        }}
      />

      {failed ? (
        <p className="mt-3 text-meta/none text-ink-muted">
          Copying was blocked. Select the link instead.
        </p>
      ) : null}

      <p aria-live="polite" className="sr-only">
        {copied === null ? "" : `${copied === "view" ? "Read only" : "Editing"} link copied.`}
      </p>
    </>
  );
}

/**
 * The row in the trip's menu that turns the menu into the page of links,
 * rather than opening a second panel over it. When the page is left, the
 * focus comes back here, where it went from.
 *
 * The chain on a desk as on a phone, since what the page hands over is two
 * links. An arrow up out of a tray read as Upload beside Export's arrow down
 * into one, and nothing here is uploaded.
 */
export function ShareLinks({ slug, editKey }: ShareLinksProps) {
  return (
    <MenuPageRow
      title="Share this trip"
      content={<SharePage slug={slug} editKey={editKey} />}
      className={MENU_ITEM}
    >
      <LinkIcon size={15} strokeWidth={2.75} className="shrink-0 max-lg:hidden" />
      <span className="max-lg:hidden">Share</span>
      <SheetRow icon={LinkIcon} title="Share trip" detail="View-only and edit links" tint="denim" />
    </MenuPageRow>
  );
}
