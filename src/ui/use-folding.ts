import { useState } from "react";
import type { FoldWay } from "./fold";

/** One row of a list as drawn: still, unfolding as it arrives, or folding away as it goes. */
export interface FoldingRow<T> {
  readonly key: string;
  readonly item: T;
  readonly fold: FoldWay | null;
}

/** A row taken off the list, drawn as it last was until it has folded away. */
interface Gone<T> {
  readonly key: string;
  readonly item: T;
  /** The row it came after, or null when it led the list. */
  readonly after: string | null;
  /** Where it stood, for when the row it came after has gone as well. */
  readonly at: number;
}

/** The list as last seen, for what a row taken off it was. */
interface Seen<T> {
  readonly scope: string;
  readonly version: unknown;
  readonly keys: string;
  readonly items: readonly T[];
}

interface FoldingList<T> {
  /** The list to draw: every row on it, and among them the rows on their way off it. */
  readonly rows: readonly FoldingRow<T>[];
  /** Told by a row's fold once it has unfolded or folded away. */
  readonly done: (key: string, way: FoldWay) => void;
}

/**
 * A list whose rows unfold as they arrive and fold away as they go, rather
 * than appearing and going in one frame (see Fold). A row taken off the list
 * is kept on it, drawn from what it last was, until it has folded away.
 *
 * Only a change to the list moves anything. The list as it is first drawn,
 * and the list of another `scope`, another day, say, are drawn at once, since
 * nothing was added to them or taken off them: they are simply what is there.
 *
 * What a row is drawn from is kept as the list was last seen, which is taken
 * again whenever its rows change and whenever `version` does, so a row that
 * goes is drawn from what it last said rather than from something older.
 * `version` is anything that is a new value exactly when what the rows say
 * may have changed, such as the answer they are drawn from.
 */
export function useFoldingList<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  scope: string,
  version: unknown,
): FoldingList<T> {
  const keys = items.map(keyOf);
  const joined = keys.join("\n");
  const [seen, setSeen] = useState<Seen<T>>({ scope, version, keys: joined, items });
  const [arriving, setArriving] = useState<ReadonlySet<string>>(() => new Set());
  const [gone, setGone] = useState<readonly Gone<T>[]>([]);

  // Adjusted during the render that carries the change, so a row is never
  // painted at its full height before it unfolds, or missing before it folds.
  if (seen.scope !== scope) {
    setSeen({ scope, version, keys: joined, items });
    setArriving(new Set());
    setGone([]);
  } else if (seen.keys !== joined) {
    const now = new Set(keys);
    const before = seen.items.map(keyOf);
    const was = new Set(before);
    const added = keys.filter((key) => !was.has(key));
    const taken: Gone<T>[] = [];
    seen.items.forEach((item, at) => {
      const key = before[at];
      if (key === undefined || now.has(key)) {
        return;
      }
      taken.push({ key, item, after: at === 0 ? null : (before[at - 1] ?? null), at });
    });
    setSeen({ scope, version, keys: joined, items });
    setArriving((old) => new Set([...[...old].filter((key) => now.has(key)), ...added]));
    // A row that has come back is on the list again, not on its way off it.
    setGone((old) => [...old.filter((row) => !now.has(row.key)), ...taken]);
  } else if (!Object.is(seen.version, version)) {
    setSeen({ scope, version, keys: joined, items });
  }

  const rows: FoldingRow<T>[] = items.map((item, at) => {
    const key = keys[at] ?? "";
    return { key, item, fold: arriving.has(key) ? "in" : null };
  });
  for (const row of gone) {
    const after =
      row.after === null ? -1 : rows.findIndex((drawn) => drawn.key === row.after);
    const place = row.after === null ? 0 : after === -1 ? Math.min(row.at, rows.length) : after + 1;
    rows.splice(place, 0, { key: row.key, item: row.item, fold: "out" });
  }

  return {
    rows,
    done: (key, way) => {
      if (way === "in") {
        setArriving((old) => {
          const left = new Set(old);
          left.delete(key);
          return left;
        });
      } else {
        setGone((old) => old.filter((row) => row.key !== key));
      }
    },
  };
}

interface FoldingValue {
  /** What to draw: the value, or the last one while it folds away; null once nothing is drawn. */
  readonly shown: string | null;
  readonly fold: FoldWay | null;
  /** Told by its fold once it has unfolded or folded away. */
  readonly done: (way: FoldWay) => void;
}

/**
 * One thing that is there or not, a warning or an error, that unfolds as it
 * comes and folds away as it goes, drawn as it last was until it has. A new
 * value in place of one already there takes its place where it stands.
 * Whatever is there as it is first drawn, or in another `scope`, is drawn at
 * once, as useFoldingList draws a list.
 *
 * `value` is words, the sentence itself, so it is compared by what it says
 * rather than by being the same element built afresh.
 */
export function useFoldingValue(value: string | null, scope: string): FoldingValue {
  const [state, setState] = useState<{
    readonly scope: string;
    readonly shown: string | null;
    readonly fold: FoldWay | null;
  }>({ scope, shown: value, fold: null });

  if (state.scope !== scope) {
    setState({ scope, shown: value, fold: null });
  } else if (value !== null && (state.shown === null || state.fold === "out")) {
    setState({ scope, shown: value, fold: "in" });
  } else if (value !== null && value !== state.shown) {
    setState({ scope, shown: value, fold: state.fold });
  } else if (value === null && state.shown !== null && state.fold !== "out") {
    setState({ scope, shown: state.shown, fold: "out" });
  }

  return {
    shown: state.shown,
    fold: state.fold,
    done: (way) => {
      setState((now) =>
        now.fold !== way ? now : way === "in" ? { ...now, fold: null } : { ...now, shown: null, fold: null },
      );
    },
  };
}
