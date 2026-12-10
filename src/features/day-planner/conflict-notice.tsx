"use client";

import type { Conflict } from "@/core/model/conflict";
import { Fold } from "@/ui/fold";
import { Notice } from "@/ui/notice";
import { useFoldingList } from "@/ui/use-folding";
import { conflictSentence } from "./conflict-sentence";
import { LAST_KNOWN } from "./leg-marks";

interface ConflictNoticeProps {
  readonly conflict: Conflict;
}

/**
 * The sentence naming the conflict, as a note on the card of the place it is
 * about, with the actual times in it. As wide as the sentence and no wider: a
 * block that ran to the card's edge read as a section of the card rather
 * than as a note on it.
 */
export function ConflictNotice({ conflict }: ConflictNoticeProps) {
  return <Notice shape="note">{conflictSentence(conflict)}</Notice>;
}

interface ConflictNoticesProps {
  /** The stop they are about. Another stop's are drawn at once rather than unfolded. */
  readonly stopId: string;
  readonly conflicts: readonly Conflict[];
  /** The gap the card's column keeps between its blocks, which a note folds in from and out to. */
  readonly gap: number;
  /**
   * Whether the times they were found with are being worked out again, so each
   * is the last one known and drawn as faint as those times are.
   */
  readonly waiting: boolean;
}

/**
 * Every conflict on a stop, each as its note, unfolding on the card as a
 * change makes it and folding away as a change mends it, rather than
 * appearing or going in one frame and moving everything under it at once,
 * so the change that did it is seen to. A card drawn for the first time,
 * opened on another day say, shows its conflicts as they are.
 *
 * Each is named by its kind, so a conflict that stays while another goes is
 * the same note, its numbers changed, rather than a new one.
 */
export function ConflictNotices({ stopId, conflicts, gap, waiting }: ConflictNoticesProps) {
  const named = conflicts.map((conflict, at) => ({
    key: `${conflict.kind}-${String(conflicts.slice(0, at).filter((one) => one.kind === conflict.kind).length)}`,
    conflict,
  }));
  const folding = useFoldingList(named, (one) => one.key, stopId, JSON.stringify(conflicts));
  return (
    <>
      {folding.rows.map(({ key, item, fold }) => (
        <Fold
          key={key}
          className={waiting ? LAST_KNOWN : undefined}
          fold={fold}
          gap={gap}
          onDone={(way) => {
            folding.done(key, way);
          }}
        >
          <ConflictNotice conflict={item.conflict} />
        </Fold>
      ))}
    </>
  );
}
