import type { DayId } from "@/core/model/day";
import type { StopId } from "@/core/model/stop";
import type { DayOrder } from "@/core/model/stop-order";
import type { EditOutcome } from "../day-actions";
import type { ArrangedStops, UnsavedChange } from "./shown-days";

/**
 * The longest a change waits for the page drawn from the one before it, in
 * case that page never comes. The server answers first and draws the page
 * after, working out any time that moved, so it can be a second or more behind
 * its answer; this is well past the slowest of them.
 */
const LONGEST_PAGE_MS = 5000;

/** The longest an order waits for a stop in the air to be let go, in case word of that never comes. */
const LONGEST_CARRY_MS = 5000;

/** Any change shown before it is saved but an order, which is sent with whatever others are waiting. */
export type ShownChange = Exclude<UnsavedChange, ArrangedStops>;

/** What the line of changes comes to, for the page to be drawn from. */
export interface SavesState {
  /** The changes shown before they are saved, oldest first. */
  readonly unsaved: readonly UnsavedChange[];
  /** How many times a change has been written down and the page drawn from it has arrived. */
  readonly saved: number;
  /** Whether any change has yet to go out, and would be lost if the page were closed now. */
  readonly unsent: boolean;
  /**
   * The changes shown that nobody has answered yet, oldest first: waiting to
   * go out, or gone and not back, which with the connection down is the same
   * thing. What the page would lose if it were closed now.
   */
  readonly unanswered: readonly UnsavedChange[];
  /**
   * Whether any change, shown first or not, is waiting to go out or gone and
   * not answered: with the connection down, one waiting for it to come back.
   */
  readonly pending: boolean;
  /**
   * Whether nothing of this page's is on its way: no change waiting, at the
   * server or kept back, no stop in the air, and no page due that has not had
   * time to come. A page drawn again now, for a change made somewhere else,
   * cannot then come between a change and its answer, or under a stop being
   * carried.
   */
  readonly settled: boolean;
}

/** Every change made to the trip on its way to the server, in the order they were made. */
export interface Saves {
  readonly state: () => SavesState;
  /** Told each time the state is a new one. Answers with how to stop being told. */
  readonly subscribe: (listener: () => void) => () => void;
  /**
   * A change seen once it is saved: sent when its turn comes, and answered
   * with what the server said of it.
   */
  readonly save: <Outcome extends EditOutcome>(send: () => Promise<Outcome>) => Promise<Outcome>;
  /**
   * A change on the screen from now on, sent when its turn comes, and off the
   * screen again if it is refused. Where the last one in line has yet to go
   * out and this leaves nothing of it to send, another length for the same
   * stay say, this takes its place.
   *
   * With `hold`, it is kept back that many milliseconds, or until something
   * else is asked for: for a control pressed over and over, each press of it a
   * change, so that they go out together as where they end up.
   */
  readonly show: (
    change: ShownChange,
    send: () => Promise<EditOutcome>,
    hold?: number,
  ) => Promise<EditOutcome>;
  /**
   * Days put in other orders: on the screen from now on, and sent together
   * with any orders still waiting, as where the days end up.
   */
  readonly arrange: (orders: readonly DayOrder[], send: SendOrders) => Promise<EditOutcome>;
  /** Told as a stop is picked up and as it is let go. */
  readonly carrying: (inTheAir: boolean) => void;
  /**
   * Told each time a page drawn by the server has reached the screen, with how
   * many times the trip had been changed when it was drawn.
   */
  readonly pageArrived: (revision?: number) => void;
}

export type SendOrders = (orders: readonly DayOrder[]) => Promise<EditOutcome>;

/** Whoever asked for a change, told what became of it. */
interface Asker<Outcome> {
  readonly answer: (outcome: Outcome) => void;
  readonly fail: (cause: unknown) => void;
}

/** What became of a change that went out: whether it was refused, and how its askers are told. */
interface Answered {
  readonly refused: boolean;
  readonly tell: () => void;
  /** How many times the trip had been changed once it was written, where the server said. */
  readonly revision?: number;
}

/** Waiting its turn, gone to the server, or written down there and waiting for the page drawn from it. */
type Stage = "waiting" | "sent" | "written";

/** A change seen once it is saved. */
interface Unseen {
  readonly kind: "unseen";
  stage: Stage;
  readonly shown: null;
  readonly send: () => Promise<Answered>;
  /** Once it is written: how many times the trip had been changed by then, where the server said. */
  revision?: number;
}

/** A change on the screen already. */
interface Seen {
  readonly kind: "seen";
  stage: Stage;
  shown: ShownChange;
  send: () => Promise<EditOutcome>;
  readonly askers: Asker<EditOutcome>[];
  /** Set while it is kept back, since the control it came from may yet be pressed again. */
  heldBack: ReturnType<typeof setTimeout> | null;
  /** Once it is written: how many times the trip had been changed by then, where the server said. */
  revision?: number;
}

/** The order some days are in, on the screen already. */
interface Arrangement {
  readonly kind: "orders";
  stage: Stage;
  shown: ArrangedStops;
  send: SendOrders;
  readonly askers: Asker<EditOutcome>[];
  /** Once it is written: how many times the trip had been changed by then, where the server said. */
  revision?: number;
}

type Entry = Unseen | Seen | Arrangement;

/**
 * Whether a page drawn when the trip had been changed `drawnAt` times holds a
 * change written at `writtenAt`. Where either is not known, as it was before
 * the server said, the first page to come after the answer is taken to.
 */
function holds(drawnAt: number | undefined, writtenAt: number | undefined): boolean {
  return drawnAt === undefined || writtenAt === undefined || writtenAt <= drawnAt;
}

/** What was said to the askers of a change, or why nothing was. */
function answering<Outcome extends EditOutcome>(
  going: Promise<Outcome>,
  askers: readonly Asker<Outcome>[],
): Promise<Answered> {
  return going.then(
    (outcome) => ({
      refused: outcome.error !== null,
      tell: () => {
        askers.forEach((asker) => {
          asker.answer(outcome);
        });
      },
      revision: outcome.revision,
    }),
    (cause: unknown) => ({
      refused: true,
      tell: () => {
        askers.forEach((asker) => {
          asker.fail(cause);
        });
      },
    }),
  );
}

/** The stop a change is about, or null for one about a day or the trip. */
function stopOf(change: ShownChange): StopId | null {
  switch (change.kind) {
    case "added":
      return change.stop.id;
    case "removed":
    case "stay":
    case "way":
    case "note":
      return change.stopId;
    case "leaves":
    case "end-removed":
    case "end-set":
    case "day-added":
    case "named":
    case "city-set":
    case "dates":
    case "day-reset":
    case "day-deleted":
      return null;
  }
}

/** The day a change is made on, or null for one about a stop wherever it is, or about the trip. */
function dayOf(change: ShownChange): DayId | null {
  switch (change.kind) {
    case "added":
    case "way":
    case "leaves":
    case "end-removed":
    case "end-set":
    case "day-added":
    case "city-set":
    case "day-reset":
    case "day-deleted":
      return change.dayId;
    case "removed":
    case "stay":
    case "note":
    case "named":
    case "dates":
      return null;
  }
}

/** What a change is a choice of, how long one stop lasts say, or null for one that is not a choice. */
function choiceOf(change: ShownChange): string | null {
  switch (change.kind) {
    case "stay":
      return `stay ${change.stopId}`;
    case "way":
      return `way ${change.dayId} ${change.stopId ?? "end"}`;
    case "leaves":
      return `leaves ${change.dayId}`;
    case "note":
      return `note ${change.stopId}`;
    case "end-set":
      return `${change.which} ${change.dayId}`;
    case "named":
      return "name";
    case "city-set":
      return `city ${change.dayId}`;
    case "added":
    case "removed":
    case "end-removed":
    case "day-added":
    case "day-reset":
    case "day-deleted":
    // Not one choice made over: each names the days it adds, and the next
    // is made on top of the days the last one added.
    case "dates":
      return null;
  }
}

/**
 * Whether a later change leaves nothing of an earlier one to be sent, or to be
 * said: the same thing chosen again, or the stop it was about taken off its
 * day. Not a stop taken off before it was ever on one, which has to be put on
 * for the taking off to mean anything.
 */
function overtakes(later: ShownChange, earlier: ShownChange): boolean {
  if (later.kind === "removed") {
    return earlier.kind !== "added" && stopOf(earlier) === later.stopId;
  }
  const choice = choiceOf(later);
  return choice !== null && choice === choiceOf(earlier);
}

/** Orders with later ones laid over them, a day's later order taking its earlier one's place. */
function laidOver(earlier: ArrangedStops, later: readonly DayOrder[]): ArrangedStops {
  const orders = new Map([...earlier.orders, ...later].map((order) => [order.dayId, order]));
  return { kind: "arranged", orders: [...orders.values()] };
}

/**
 * The line every change to the trip is sent in, one at a time, so each reaches
 * the server after the ones it was made on top of: a note on a stop after the
 * stop, and a place after the place it is measured from.
 *
 * A change shown first is followed by its page as well as its answer, since the
 * page is what fills in the times it was shown without. Another sent before
 * that page is drawn keeps it from being drawn at all, and places added one
 * after another would then all wait for the last. So the next change lets the
 * page come first, as long as every change still waiting is on the screen
 * already and has nobody waiting on it. One that is not has somebody watching
 * a control for it, and the page cannot be drawn while they are: it goes
 * straight on, and the one page that follows is drawn from both.
 *
 * Orders wait together. The first goes out at once; stops moved again while it
 * is on its way are one order by the time it is back, so the day is timed for
 * where they all went rather than for every place they passed through, and
 * paid for once. Not while another stop is in the air, since letting it go is
 * about to change the order again. One thing chosen over and over waits the
 * same way: of the ways to get somewhere tried one after another, only the
 * first and the last are ever sent.
 *
 * An order refused with a later one waiting is not a move undone. The later
 * one was made on top of it and carries it, so whoever asked for the first
 * hears what becomes of the second. The same goes for something chosen again
 * since, and for a choice about a stop taken off its day since. What was still
 * to be done to a place that is refused goes with the place, and only whoever
 * added it is told why.
 *
 * A change written is let go of once a page that holds it has come: one drawn
 * when the trip had been changed as many times as it had once the change was
 * written, or more. The page is drawn again whenever the trip is changed
 * somewhere else as well, and a page drawn just before the change was written
 * can come after its answer. The change stays on the screen through that page,
 * rather than going and coming back.
 */
export function createSaves(): Saves {
  let line: readonly Entry[] = [];
  let state: SavesState = {
    unsaved: [],
    saved: 0,
    unsent: false,
    unanswered: [],
    pending: false,
    settled: true,
  };
  let saved = 0;
  /** Whether a change is at the server, with its answer still to come. */
  let asking = false;
  /** Set while the page drawn from a change that was shown first is still to come. */
  let pageDue: ReturnType<typeof setTimeout> | null = null;
  /**
   * Set while a change of any kind has been written and the page that holds
   * it has not yet had time to come. Once it has had time, the page is taken
   * to be lost, and the line is settled with the change still on it, for the
   * next page to hold.
   */
  let drawing: ReturnType<typeof setTimeout> | null = null;
  let inTheAir = false;
  let carry: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  /** Says the state again if it is a new one, a list being the same list while what is in it is. */
  const settle = (): void => {
    const shown = line.flatMap((entry) => (entry.shown === null ? [] : [entry.shown]));
    const open = line.flatMap((entry) =>
      entry.shown === null || entry.stage === "written" ? [] : [entry.shown],
    );
    const sameAs = (list: readonly UnsavedChange[], was: readonly UnsavedChange[]): boolean =>
      list.length === was.length && list.every((change, at) => change === was[at]);
    const same = sameAs(shown, state.unsaved);
    const sameOpen = sameAs(open, state.unanswered);
    const unsent = line.some((entry) => entry.stage === "waiting");
    const pending = line.some((entry) => entry.stage !== "written");
    const settled =
      !inTheAir &&
      line.every((entry) => entry.stage === "written") &&
      (line.length === 0 || drawing === null);
    if (
      same &&
      sameOpen &&
      unsent === state.unsent &&
      pending === state.pending &&
      settled === state.settled &&
      saved === state.saved
    ) {
      return;
    }
    state = {
      unsaved: same ? state.unsaved : shown,
      saved,
      unsent,
      unanswered: sameOpen ? state.unanswered : open,
      pending,
      settled,
    };
    listeners.forEach((listener) => {
      listener();
    });
  };

  /**
   * The change still waiting that a refused one is let go of for, and that its
   * askers then hear of instead, or undefined.
   */
  const madeSince = (refused: Seen | Arrangement): Seen | Arrangement | undefined =>
    line.find(
      (entry): entry is Seen | Arrangement =>
        entry.stage === "waiting" &&
        (refused.kind === "orders"
          ? entry.kind === "orders"
          : entry.kind === "seen" && overtakes(entry.shown, refused.shown)),
    );

  /**
   * Whether a stop is on its way off its day, with nothing left to set about
   * it: the length of a stay chosen by pressing the stop's own cross, which put
   * the columns away and took the stop off in the one press.
   */
  const takenOff = (stopId: StopId | null): boolean =>
    stopId !== null &&
    line.some((entry) => entry.shown?.kind === "removed" && entry.shown.stopId === stopId);

  /**
   * Takes out of the line what was still to be done to a stop or a day that
   * never came to be, a day added on its own or by new dates: to a day, that
   * includes the stops put on it and what was done to them.
   */
  const orphansOf = (refused: Entry): readonly Seen[] => {
    if (refused.kind !== "seen") {
      return [];
    }
    const { shown } = refused;
    const days = new Set(
      shown.kind === "day-added"
        ? [shown.dayId]
        : shown.kind === "dates"
          ? shown.addedDayIds
          : [],
    );
    const stops = new Set(shown.kind === "added" ? [shown.stop.id] : []);
    if (days.size === 0 && stops.size === 0) {
      return [];
    }
    for (const entry of line) {
      if (entry.kind === "seen" && entry.shown.kind === "added" && days.has(entry.shown.dayId)) {
        stops.add(entry.shown.stop.id);
      }
    }
    const orphaned = (change: ShownChange): boolean => {
      const day = dayOf(change);
      const stop = stopOf(change);
      return (day !== null && days.has(day)) || (stop !== null && stops.has(stop));
    };
    const orphans = line.filter(
      (entry): entry is Seen => entry.kind === "seen" && orphaned(entry.shown),
    );
    line = line.filter((entry) => entry.kind !== "seen" || !orphans.includes(entry));
    return orphans;
  };

  /** Keeps a change back for as long as is asked, from now, and lets it go when nothing is. */
  const holdBack = (entry: Seen, hold?: number): void => {
    if (entry.heldBack !== null) {
      clearTimeout(entry.heldBack);
    }
    entry.heldBack =
      hold === undefined
        ? null
        : setTimeout(() => {
            entry.heldBack = null;
            sendNext();
          }, hold);
  };

  const pageCame = (): void => {
    if (pageDue !== null) {
      clearTimeout(pageDue);
      pageDue = null;
    }
    settle();
    sendNext();
  };

  const finished = (entry: Entry, { refused, tell, revision }: Answered): void => {
    asking = false;
    if (!refused) {
      entry.stage = "written";
      entry.revision = revision;
      if (drawing !== null) {
        clearTimeout(drawing);
      }
      drawing = setTimeout(() => {
        drawing = null;
        settle();
      }, LONGEST_PAGE_MS);
      settle();
      tell();
      if (entry.shown !== null) {
        pageDue ??= setTimeout(pageCame, LONGEST_PAGE_MS);
      }
      sendNext();
      return;
    }
    line = line.filter((one) => one !== entry);
    const later = entry.kind === "unseen" ? undefined : madeSince(entry);
    if (entry.kind !== "unseen" && later !== undefined) {
      if (entry.kind === "orders" && later.kind === "orders") {
        later.shown = laidOver(entry.shown, later.shown.orders);
      }
      later.askers.unshift(...entry.askers);
      settle();
    } else {
      const orphans = orphansOf(entry);
      // Off the screen first, so what is said about it is said of where it went back to.
      settle();
      tell();
      orphans.forEach((orphan) => {
        holdBack(orphan);
        orphan.askers.forEach((asker) => {
          asker.answer({ error: null });
        });
      });
    }
    sendNext();
  };

  const sendNext = (): void => {
    const waiting = line.filter((entry) => entry.stage === "waiting");
    const next = waiting[0];
    if (asking || next === undefined || (next.kind === "orders" && inTheAir)) {
      return;
    }
    if (next.kind === "seen") {
      if (next.heldBack !== null && waiting.length === 1) {
        return;
      }
      holdBack(next);
    }
    if (pageDue !== null && waiting.every((entry) => entry.shown !== null)) {
      return;
    }
    asking = true;
    next.stage = "sent";
    settle();
    const answered =
      next.kind === "unseen"
        ? next.send()
        : answering(
            next.kind === "orders" ? next.send(next.shown.orders) : next.send(),
            next.askers,
          );
    void answered.then((answer) => {
      finished(next, answer);
    });
  };

  const join = (entry: Entry): void => {
    line = [...line, entry];
    settle();
    sendNext();
  };

  return {
    state: () => state,

    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    save: (send) =>
      new Promise((answer, fail) => {
        join({
          kind: "unseen",
          stage: "waiting",
          shown: null,
          send: () => answering(send(), [{ answer, fail }]),
        });
      }),

    show: (change, send, hold) =>
      new Promise((answer, fail) => {
        if (takenOff(stopOf(change))) {
          answer({ error: null });
          return;
        }
        const last = line[line.length - 1];
        if (last?.kind === "seen" && last.stage === "waiting" && overtakes(change, last.shown)) {
          last.shown = change;
          last.send = send;
          last.askers.push({ answer, fail });
          holdBack(last, hold);
          settle();
          sendNext();
          return;
        }
        const entry: Seen = {
          kind: "seen",
          stage: "waiting",
          shown: change,
          send,
          askers: [{ answer, fail }],
          heldBack: null,
        };
        holdBack(entry, hold);
        join(entry);
      }),

    arrange: (orders, send) =>
      new Promise((answer, fail) => {
        // Only orders nothing was asked for after: a stop added since would be
        // named in an order sent ahead of it.
        const last = line[line.length - 1];
        if (last?.kind === "orders" && last.stage === "waiting") {
          last.shown = laidOver(last.shown, orders);
          last.send = send;
          last.askers.push({ answer, fail });
          settle();
          sendNext();
          return;
        }
        join({
          kind: "orders",
          stage: "waiting",
          shown: { kind: "arranged", orders },
          send,
          askers: [{ answer, fail }],
        });
      }),

    carrying: (on) => {
      clearTimeout(carry);
      inTheAir = on;
      settle();
      if (on) {
        carry = setTimeout(() => {
          inTheAir = false;
          settle();
          sendNext();
        }, LONGEST_CARRY_MS);
        return;
      }
      // Once whoever is letting the stop go has said where, which is the order
      // the ones waiting go out with.
      queueMicrotask(sendNext);
    },

    pageArrived: (revision) => {
      // A page drawn before a change was written does not hold it, and one
      // drawn again for somebody else's change can come in between, so a
      // change written later than the page stays on the screen until a page
      // that holds it has come.
      const left = line.filter(
        (entry) => entry.stage !== "written" || !holds(revision, entry.revision),
      );
      if (left.length === line.length) {
        return;
      }
      line = left;
      saved += 1;
      if (line.every((entry) => entry.stage !== "written")) {
        if (drawing !== null) {
          clearTimeout(drawing);
          drawing = null;
        }
        settle();
        pageCame();
        return;
      }
      settle();
    },
  };
}
