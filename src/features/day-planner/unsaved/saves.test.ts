import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TravelMode } from "@/core/model/leg";
import type { DayOrder } from "@/core/model/stop-order";
import type { EditOutcome } from "../day-actions";
import type { Saves, ShownChange } from "./saves";
import { createSaves } from "./saves";
import type { AddedStop } from "./shown-days";

const DONE: EditOutcome = { error: null };
const REFUSED: EditOutcome = { error: "Too many changes." };

/** A server that answers when it is told to, and keeps what it was sent, in order. */
function server() {
  const sent: string[] = [];
  const replies: { readonly answer: (outcome: EditOutcome) => void; readonly fail: () => void }[] =
    [];
  const take = (what: string): Promise<EditOutcome> => {
    sent.push(what);
    return new Promise((answer, reject) => {
      replies.push({
        answer,
        fail: () => {
          reject(new Error("The connection went."));
        },
      });
    });
  };
  /** Everything that follows from an answer, run before the next line of the test. */
  const settled = (): Promise<unknown> => vi.advanceTimersByTimeAsync(0);
  return {
    sent,
    take,
    /** An order as it was sent: "one:ba two:c". */
    takeOrders: (orders: readonly DayOrder[]) =>
      take(orders.map(({ dayId, stopIds }) => `${dayId}:${stopIds.join("")}`).join(" ")),
    reply: async (outcome: EditOutcome = DONE) => {
      replies.shift()?.answer(outcome);
      await settled();
    },
    hangUp: async () => {
      replies.shift()?.fail();
      await settled();
    },
  };
}

function added(id: string): AddedStop {
  return {
    kind: "added",
    dayId: "one",
    placed: true,
    stop: {
      id,
      place: {
        id,
        providerPlaceId: id,
        name: id,
        address: null,
        position: { lat: 0, lng: 0 },
        openingHours: null,
      },
      stayMinutes: 60,
      travelMode: "walk",
      note: null,
    },
  };
}

function order(dayId: string, stopIds: string): readonly DayOrder[] {
  return [{ dayId, stopIds: [...stopIds] }];
}

/** One end of day one made a place, which is called what it is known by. */
function endAt(which: "start" | "end", placeId: string): ShownChange {
  return {
    kind: "end-set",
    dayId: "one",
    which,
    placed: false,
    place: {
      id: placeId,
      providerPlaceId: placeId,
      name: placeId,
      address: null,
      position: { lat: 0, lng: 0 },
      openingHours: null,
    },
  };
}

function stay(stopId: string, stayMinutes: number): ShownChange {
  return { kind: "stay", stopId, stayMinutes };
}

function way(stopId: string | null, mode: TravelMode): ShownChange {
  return { kind: "way", dayId: "one", stopId, mode };
}

function removed(stopId: string): ShownChange {
  return { kind: "removed", stopId };
}

function note(stopId: string, words: string | null): ShownChange {
  return { kind: "note", stopId, note: words };
}

/** Written, when the trip had been changed this many times. */
function writtenAt(revision: number): EditOutcome {
  return { error: null, revision };
}

/** What is on the screen ahead of the server: a stop by its name, an order as its stops, a choice as what it is. */
function onScreen(saves: Saves): readonly string[] {
  return saves.state().unsaved.map((change) => {
    switch (change.kind) {
      case "added":
        return change.stop.id;
      case "arranged":
        return change.orders.map(({ dayId, stopIds }) => `${dayId}:${stopIds.join("")}`).join(" ");
      case "removed":
        return `no ${change.stopId}`;
      case "end-removed":
        return `no ${change.which} on ${change.dayId}`;
      case "stay":
        return `${change.stopId} for ${String(change.stayMinutes)}`;
      case "way":
        return `${change.mode} to ${change.stopId ?? "the end"}`;
      case "leaves":
        return `${change.dayId} at ${String(change.startAtMinutes)}`;
      case "note":
        return `${change.stopId} says ${change.note ?? "nothing"}`;
      case "end-set":
        return `${change.dayId} ${change.which}s at ${change.place.name}`;
      case "day-added":
        return `day ${change.dayId}`;
      case "named":
        return `called ${change.title}`;
      case "city-set":
        return `${change.dayId} in ${change.city.name}`;
      case "dates":
        return `${change.startDate} to ${change.endDate}`;
      case "day-reset":
        return `${change.dayId} started over`;
      case "day-deleted":
        return `no ${change.dayId}`;
    }
  });
}

/** The changes nobody has answered yet, said the same way. */
function unanswered(saves: Saves): readonly string[] {
  const { unanswered: open } = saves.state();
  return open.map((change) => (change.kind === "added" ? change.stop.id : change.kind));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("a change shown before it is saved", () => {
  it("is on the screen at once, until the page drawn from it has arrived", async () => {
    const saves = createSaves();
    const at = server();
    const outcome = saves.show(added("zoo"), () => at.take("zoo"));

    expect(at.sent).toEqual(["zoo"]);
    expect(onScreen(saves)).toEqual(["zoo"]);

    await at.reply();
    expect(await outcome).toBe(DONE);
    expect(onScreen(saves)).toEqual(["zoo"]);
    expect(saves.state().saved).toBe(0);

    saves.pageArrived();
    expect(onScreen(saves)).toEqual([]);
    expect(saves.state().saved).toBe(1);
  });

  it("is off the screen by the time whoever asked hears it was refused", async () => {
    const saves = createSaves();
    const at = server();
    const heard = saves.show(added("zoo"), () => at.take("zoo"))
      .then((outcome) => ({ outcome, screen: onScreen(saves) }));

    await at.reply(REFUSED);
    expect(await heard).toEqual({ outcome: REFUSED, screen: [] });
    expect(saves.state().saved).toBe(0);
  });

  it("is off the screen when the connection goes, and whoever asked is told", async () => {
    const saves = createSaves();
    const at = server();
    const heard = expect(saves.show(added("zoo"), () => at.take("zoo"))).rejects.toThrow(
      "The connection went.",
    );
    const next = saves.show(added("park"), () => at.take("park"));

    await at.hangUp();
    await heard;
    expect(onScreen(saves)).toEqual(["park"]);

    await at.reply();
    expect(await next).toBe(DONE);
  });
});

describe("changes made one after another", () => {
  it("go out one at a time, each once the last one's page is on the screen", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(added("park"), () => at.take("park"));

    expect(onScreen(saves)).toEqual(["zoo", "park"]);
    expect(at.sent).toEqual(["zoo"]);

    // The answer comes first, and the page a good while after it.
    await at.reply();
    await vi.advanceTimersByTimeAsync(1500);
    expect(at.sent).toEqual(["zoo"]);

    saves.pageArrived();
    expect(at.sent).toEqual(["zoo", "park"]);
    expect(onScreen(saves)).toEqual(["park"]);
  });

  it("wait for the last one's page when they are made after its answer, too", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    await at.reply();
    void saves.show(added("park"), () => at.take("park"));

    expect(at.sent).toEqual(["zoo"]);
    saves.pageArrived();
    expect(at.sent).toEqual(["zoo", "park"]);
  });

  it("do not wait for ever for a page that never comes", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(added("park"), () => at.take("park"));

    await at.reply();
    await vi.advanceTimersByTimeAsync(4999);
    expect(at.sent).toEqual(["zoo"]);
    await vi.advanceTimersByTimeAsync(1);
    expect(at.sent).toEqual(["zoo", "park"]);
  });

  it("do not wait for a page while somebody is watching a control for an answer", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(added("park"), () => at.take("park"));
    void saves.save(() => at.take("note"));

    // The note holds every page up until it is answered, so nothing ahead of
    // it waits for one: the two would wait for each other.
    await at.reply();
    expect(at.sent).toEqual(["zoo", "park"]);
    await at.reply();
    expect(at.sent).toEqual(["zoo", "park", "note"]);

    // The one page that comes is drawn from all three.
    await at.reply();
    expect(onScreen(saves)).toEqual(["zoo", "park"]);
    saves.pageArrived();
    expect(onScreen(saves)).toEqual([]);
    expect(saves.state().saved).toBe(1);
  });

  it("follow at once on one that was not shown first, which has nothing to fill in", async () => {
    const saves = createSaves();
    const at = server();
    void saves.save(() => at.take("stay"));
    void saves.save(() => at.take("note"));

    await at.reply();
    expect(at.sent).toEqual(["stay", "note"]);
  });

  it("go on after one is refused", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(added("park"), () => at.take("park"));

    await at.reply(REFUSED);
    expect(at.sent).toEqual(["zoo", "park"]);
    expect(onScreen(saves)).toEqual(["park"]);
  });

  it("are said to be unsent until the last has gone out", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    expect(saves.state().unsent).toBe(false);

    void saves.show(added("park"), () => at.take("park"));
    expect(saves.state().unsent).toBe(true);

    await at.reply();
    saves.pageArrived();
    expect(saves.state().unsent).toBe(false);
  });
});

describe("stops moved one after another", () => {
  it("go out at once, and then together as where they end up", async () => {
    const saves = createSaves();
    const at = server();
    const first = saves.arrange(order("one", "bac"), at.takeOrders);
    const second = saves.arrange(order("one", "bca"), at.takeOrders);
    const third = saves.arrange(
      [...order("one", "ca"), ...order("two", "db")],
      at.takeOrders,
    );

    expect(at.sent).toEqual(["one:bac"]);
    expect(onScreen(saves)).toEqual(["one:bac", "one:ca two:db"]);

    await at.reply();
    expect(await first).toBe(DONE);
    saves.pageArrived();
    expect(at.sent).toEqual(["one:bac", "one:ca two:db"]);

    await at.reply();
    expect(await Promise.all([second, third])).toEqual([DONE, DONE]);
    saves.pageArrived();
    expect(onScreen(saves)).toEqual([]);
    expect(at.sent).toHaveLength(2);
  });

  it("keep their place behind a stop that was added before they were moved", async () => {
    const saves = createSaves();
    const at = server();
    void saves.arrange(order("one", "ba"), at.takeOrders);
    void saves.arrange(order("one", "ab"), at.takeOrders);
    void saves.show(added("z"), () => at.take("zoo"));
    void saves.arrange(order("one", "zab"), at.takeOrders);

    for (let turn = 0; turn < 4; turn += 1) {
      await at.reply();
      saves.pageArrived();
    }
    expect(at.sent).toEqual(["one:ba", "one:ab", "zoo", "one:zab"]);
  });

  it("wait while another stop is in the air, and go with where it is let go", async () => {
    const saves = createSaves();
    const at = server();
    void saves.arrange(order("one", "bacd"), at.takeOrders);
    void saves.arrange(order("one", "bcad"), at.takeOrders);

    saves.carrying(true);
    await at.reply();
    saves.pageArrived();
    expect(at.sent).toEqual(["one:bacd"]);

    // Let go, as the planner says it: carrying nothing, and then where it went.
    saves.carrying(false);
    void saves.arrange(order("one", "bcda"), at.takeOrders);
    expect(at.sent).toEqual(["one:bacd", "one:bcda"]);
  });

  it("go out when the stop in the air is put back where it was", async () => {
    const saves = createSaves();
    const at = server();
    void saves.arrange(order("one", "bac"), at.takeOrders);
    void saves.arrange(order("one", "bca"), at.takeOrders);

    saves.carrying(true);
    await at.reply();
    saves.pageArrived();
    saves.carrying(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(at.sent).toEqual(["one:bac", "one:bca"]);
  });

  it("go out in the end if nobody says the stop was let go", async () => {
    const saves = createSaves();
    const at = server();
    void saves.arrange(order("one", "bac"), at.takeOrders);
    void saves.arrange(order("one", "bca"), at.takeOrders);

    saves.carrying(true);
    await at.reply();
    saves.pageArrived();
    await vi.advanceTimersByTimeAsync(4999);
    expect(at.sent).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(at.sent).toEqual(["one:bac", "one:bca"]);
  });

  it("are not undone by a refusal while a later order carries them", async () => {
    const saves = createSaves();
    const at = server();
    const first = saves.arrange([...order("one", "a"), ...order("two", "db")], at.takeOrders);
    const second = saves.arrange(order("one", ""), at.takeOrders);

    await at.reply(REFUSED);
    // The second goes with what only the first had said, of the other day.
    expect(at.sent).toEqual(["one:a two:db", "one: two:db"]);
    expect(onScreen(saves)).toEqual(["one: two:db"]);

    await at.reply();
    expect(await Promise.all([first, second])).toEqual([DONE, DONE]);
  });

  it("all go back, and everyone who asked is told, when the last order is refused too", async () => {
    const saves = createSaves();
    const at = server();
    const first = saves.arrange(order("one", "bac"), at.takeOrders);
    const second = saves.arrange(order("one", "bca"), at.takeOrders);

    await at.reply(REFUSED);
    await at.reply(REFUSED);
    expect(await Promise.all([first, second])).toEqual([REFUSED, REFUSED]);
    expect(onScreen(saves)).toEqual([]);
  });
});

describe("one thing chosen over and over", () => {
  it("goes out at once, and then as the last it was set to", async () => {
    const saves = createSaves();
    const at = server();
    const asked = (["drive", "transit", "walk"] as const).map((mode) =>
      saves.show(way("b", mode), () => at.take(mode)),
    );

    expect(at.sent).toEqual(["drive"]);
    expect(onScreen(saves)).toEqual(["drive to b", "walk to b"]);

    await at.reply();
    saves.pageArrived();
    expect(at.sent).toEqual(["drive", "walk"]);

    await at.reply();
    expect(await Promise.all(asked)).toEqual([DONE, DONE, DONE]);
  });

  it("leaves alone what is chosen of anything else", async () => {
    const saves = createSaves();
    const at = server();
    const all: ShownChange[] = [
      stay("a", 90),
      stay("b", 90),
      way("b", "drive"),
      way(null, "drive"),
      { kind: "leaves", dayId: "one", startAtMinutes: 600 },
      { kind: "leaves", dayId: "two", startAtMinutes: 600 },
      { kind: "end-removed", dayId: "one", which: "start" },
      { kind: "end-removed", dayId: "one", which: "end" },
    ];
    all.forEach((change, index) => {
      void saves.show(change, () => at.take(String(index)));
    });

    for (let turn = 0; turn < all.length; turn += 1) {
      await at.reply();
      saves.pageArrived();
    }
    expect(at.sent).toEqual(all.map((_change, index) => String(index)));
  });

  it("keeps its place behind an order it was chosen after, which would undo it", async () => {
    const saves = createSaves();
    const at = server();
    void saves.save(() => at.take("note"));
    void saves.show(way("b", "drive"), () => at.take("drive"));
    void saves.arrange(order("one", "ba"), at.takeOrders);
    void saves.show(way("b", "walk"), () => at.take("walk"));

    for (let turn = 0; turn < 4; turn += 1) {
      await at.reply();
      saves.pageArrived();
    }
    expect(at.sent).toEqual(["note", "drive", "one:ba", "walk"]);
  });

  it("is not said to be refused while what was chosen since is still to go", async () => {
    const saves = createSaves();
    const at = server();
    const first = saves.show(stay("a", 90), () => at.take("90"));
    const second = saves.show(stay("a", 120), () => at.take("120"));

    await at.reply(REFUSED);
    expect(at.sent).toEqual(["90", "120"]);
    expect(onScreen(saves)).toEqual(["a for 120"]);

    await at.reply();
    expect(await Promise.all([first, second])).toEqual([DONE, DONE]);
  });

  it("goes back, and everyone who asked is told, when the last of it is refused too", async () => {
    const saves = createSaves();
    const at = server();
    const first = saves.show(stay("a", 90), () => at.take("90"));
    const second = saves.show(stay("a", 120), () => at.take("120"));

    await at.reply(REFUSED);
    await at.reply(REFUSED);
    expect(await Promise.all([first, second])).toEqual([REFUSED, REFUSED]);
    expect(onScreen(saves)).toEqual([]);
  });
});

describe("a control pressed over and over", () => {
  it("shows every press, and is sent once the presses stop", async () => {
    const saves = createSaves();
    const at = server();
    for (const minutes of [75, 90, 105]) {
      void saves.show(stay("a", minutes), () => at.take(String(minutes)), 700);
      expect(onScreen(saves)).toEqual([`a for ${String(minutes)}`]);
      await vi.advanceTimersByTimeAsync(600);
    }
    expect(at.sent).toEqual([]);
    expect(saves.state().unsent).toBe(true);

    await vi.advanceTimersByTimeAsync(100);
    expect(at.sent).toEqual(["105"]);
    expect(saves.state().unsent).toBe(false);
  });

  it("goes at once when something else is asked for", () => {
    const saves = createSaves();
    const at = server();
    void saves.show(stay("a", 75), () => at.take("75"), 700);
    void saves.arrange(order("one", "ba"), at.takeOrders);
    expect(at.sent).toEqual(["75"]);
  });

  it("does not go twice when its moment comes after it has gone", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(stay("a", 75), () => at.take("75"), 700);
    void saves.save(() => at.take("note"));
    await at.reply();
    await at.reply();
    saves.pageArrived();
    await vi.advanceTimersByTimeAsync(2000);
    expect(at.sent).toEqual(["75", "note"]);
  });
});

describe("a stop taken off its day", () => {
  it("takes whatever was still to be set about it with it", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(way("b", "drive"), () => at.take("drive"));
    const longer = saves.show(stay("a", 90), () => at.take("90"));
    const gone = saves.show(removed("a"), () => at.take("no a"));

    expect(onScreen(saves)).toEqual(["drive to b", "no a"]);
    await at.reply();
    saves.pageArrived();
    expect(at.sent).toEqual(["drive", "no a"]);
    await at.reply();
    expect(await Promise.all([longer, gone])).toEqual([DONE, DONE]);
  });

  it("leaves nothing to be said of a choice about it that was refused", async () => {
    const saves = createSaves();
    const at = server();
    const longer = saves.show(stay("a", 90), () => at.take("90"));
    const gone = saves.show(removed("a"), () => at.take("no a"));

    await at.reply(REFUSED);
    await at.reply();
    expect(await Promise.all([longer, gone])).toEqual([DONE, DONE]);
  });

  it("has nothing more set about it, and nobody is told that it could not be", async () => {
    const saves = createSaves();
    const at = server();
    const gone = saves.show(removed("a"), () => at.take("no a"));
    const longer = saves.show(stay("a", 90), () => at.take("90"));

    expect(await longer).toEqual(DONE);
    expect(onScreen(saves)).toEqual(["no a"]);
    await at.reply();
    expect(await gone).toBe(DONE);
    expect(at.sent).toEqual(["no a"]);
  });

  it("is put on first when it was never saved", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("park"), () => at.take("park"));
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(removed("zoo"), () => at.take("no zoo"));

    for (let turn = 0; turn < 3; turn += 1) {
      await at.reply();
      saves.pageArrived();
    }
    expect(at.sent).toEqual(["park", "zoo", "no zoo"]);
  });
});

describe("a place that is refused", () => {
  it("takes what was still to be done to it with it, and only whoever added it is told", async () => {
    const saves = createSaves();
    const at = server();
    const adding = saves.show(added("zoo"), () => at.take("zoo"));
    const longer = saves.show(stay("zoo", 90), () => at.take("90"), 700);
    const other = saves.show(stay("a", 30), () => at.take("30"));
    const gone = saves.show(removed("zoo"), () => at.take("no zoo"));

    await at.reply(REFUSED);
    expect(await Promise.all([adding, longer, gone])).toEqual([REFUSED, DONE, DONE]);
    expect(onScreen(saves)).toEqual(["a for 30"]);

    await at.reply();
    expect(await other).toBe(DONE);
    await vi.advanceTimersByTimeAsync(2000);
    expect(at.sent).toEqual(["zoo", "30"]);
  });
});

describe("a day that is refused", () => {
  it("takes what was still to be done on it with it, places on it included", async () => {
    const saves = createSaves();
    const at = server();
    const day: ShownChange = { kind: "day-added", dayId: "two" };
    const adding = saves.show(day, () => at.take("day two"));
    const zoo: AddedStop = { ...added("zoo"), dayId: "two" };
    const onIt = saves.show(zoo, () => at.take("zoo"));
    const longer = saves.show(stay("zoo", 90), () => at.take("90"));
    const leaves = saves.show({ kind: "leaves", dayId: "two", startAtMinutes: 600 }, () =>
      at.take("10:00"),
    );
    const other = saves.show(stay("a", 30), () => at.take("30"));

    await at.reply(REFUSED);
    expect(await Promise.all([adding, onIt, longer, leaves])).toEqual([REFUSED, DONE, DONE, DONE]);
    expect(onScreen(saves)).toEqual(["a for 30"]);

    await at.reply();
    expect(await other).toBe(DONE);
    expect(at.sent).toEqual(["day two", "30"]);
  });
});

describe("new dates that are refused", () => {
  it("take the days they added with them, and what was done on those days", async () => {
    const saves = createSaves();
    const at = server();
    const dates: ShownChange = {
      kind: "dates",
      startDate: "2026-12-01",
      endDate: "2026-12-04",
      addedDayIds: ["four"],
      stopsTakenOff: [],
    };
    const asked = saves.show(dates, () => at.take("dates"));
    const onFour = saves.show({ ...added("zoo"), dayId: "four" }, () => at.take("zoo"));
    const elsewhere = saves.show(stay("a", 30), () => at.take("30"));

    await at.reply(REFUSED);
    expect(await Promise.all([asked, onFour])).toEqual([REFUSED, DONE]);
    expect(onScreen(saves)).toEqual(["a for 30"]);
    await at.reply();
    expect(await elsewhere).toBe(DONE);
    expect(at.sent).toEqual(["dates", "30"]);
  });

  it("are each sent, one after another, since each is made on the days the last one added", async () => {
    const saves = createSaves();
    const at = server();
    const longer = (endDate: string, addedDayIds: readonly string[]): ShownChange => ({
      kind: "dates",
      startDate: "2026-12-01",
      endDate,
      addedDayIds,
      stopsTakenOff: [],
    });
    void saves.show(longer("2026-12-04", ["four"]), () => at.take("to the 4th"));
    void saves.show(longer("2026-12-05", ["five"]), () => at.take("to the 5th"));
    void saves.show(longer("2026-12-06", ["six"]), () => at.take("to the 6th"));

    expect(onScreen(saves)).toHaveLength(3);
    for (let left = 3; left > 0; left -= 1) {
      await at.reply();
      saves.pageArrived();
    }
    expect(at.sent).toEqual(["to the 4th", "to the 5th", "to the 6th"]);
  });
});

describe("a day taken off", () => {
  it("goes with a day added that is refused, without being sent", async () => {
    const saves = createSaves();
    const at = server();
    const adding = saves.show({ kind: "day-added", dayId: "four" }, () => at.take("add four"));
    const deleting = saves.show({ kind: "day-deleted", dayId: "four", stopsTakenOff: [] }, () =>
      at.take("delete four"),
    );

    expect(onScreen(saves)).toEqual(["day four", "no four"]);
    await at.reply(REFUSED);
    expect(await Promise.all([adding, deleting])).toEqual([REFUSED, DONE]);
    expect(onScreen(saves)).toEqual([]);
    expect(at.sent).toEqual(["add four"]);
  });

  it("is on the screen until refused, then back", async () => {
    const saves = createSaves();
    const at = server();
    const deleting = saves.show({ kind: "day-deleted", dayId: "two", stopsTakenOff: [] }, () => at.take("delete two"));
    const resetting = saves.show({ kind: "day-reset", dayId: "one", stopsTakenOff: ["a"] }, () => at.take("reset one"));

    expect(onScreen(saves)).toEqual(["no two", "one started over"]);
    await at.reply(REFUSED);
    expect(await deleting).toEqual(REFUSED);
    expect(onScreen(saves)).toEqual(["one started over"]);
    await at.reply();
    expect(await resetting).toEqual(DONE);
    expect(at.sent).toEqual(["delete two", "reset one"]);
  });
});

describe("a day's city chosen over and over", () => {
  it("goes out at once, and then as the last city chosen", async () => {
    const saves = createSaves();
    const at = server();
    const city = (name: string): ShownChange => ({
      kind: "city-set",
      dayId: "one",
      city: { providerPlaceId: `g-${name}`, name, position: { lat: 0, lng: 0 } },
      placed: false,
    });
    const asked = ["Hue", "Hoi An", "Da Nang"].map((name) => saves.show(city(name), () => at.take(name)));

    expect(onScreen(saves)).toEqual(["one in Hue", "one in Da Nang"]);
    await at.reply();
    saves.pageArrived();
    await at.reply();
    expect(at.sent).toEqual(["Hue", "Da Nang"]);
    expect(await Promise.all(asked)).toEqual([DONE, DONE, DONE]);
  });
});

describe("an end chosen over and over", () => {
  it("goes out at once, and then as the last place chosen for it", async () => {
    const saves = createSaves();
    const at = server();
    const asked = ["hotel", "station", "pier"].map((placeId) =>
      saves.show(endAt("end", placeId), () => at.take(placeId)),
    );

    expect(onScreen(saves)).toEqual(["one ends at hotel", "one ends at pier"]);

    await at.reply();
    saves.pageArrived();
    await at.reply();
    expect(at.sent).toEqual(["hotel", "pier"]);
    expect(await Promise.all(asked)).toEqual([DONE, DONE, DONE]);
  });

  it("leaves the other end alone", async () => {
    const saves = createSaves();
    const at = server();
    const asked = [
      saves.show(endAt("end", "hotel"), () => at.take("end hotel")),
      saves.show(endAt("end", "station"), () => at.take("end station")),
      saves.show(endAt("start", "station"), () => at.take("start station")),
    ];

    expect(onScreen(saves)).toEqual([
      "one ends at hotel",
      "one ends at station",
      "one starts at station",
    ]);
    await at.reply();
    saves.pageArrived();
    await at.reply();
    saves.pageArrived();
    await at.reply();
    expect(at.sent).toEqual(["end hotel", "end station", "start station"]);
    expect(await Promise.all(asked)).toEqual([DONE, DONE, DONE]);
  });
});

describe("the state", () => {
  it("is the same one until something in it changes, and is said each time it does", async () => {
    const saves = createSaves();
    const at = server();
    const heard = vi.fn();
    const stop = saves.subscribe(heard);

    const before = saves.state();
    saves.pageArrived();
    expect(saves.state()).toBe(before);
    expect(heard).not.toHaveBeenCalled();

    void saves.show(added("zoo"), () => at.take("zoo"));
    const shown = saves.state().unsaved;
    void saves.save(() => at.take("note"));
    // A change that is not shown alters nothing that is.
    expect(saves.state().unsaved).toBe(shown);

    stop();
    const calls = heard.mock.calls.length;
    await at.reply();
    saves.pageArrived();
    expect(heard).toHaveBeenCalledTimes(calls);
  });
});

describe("a page drawn again for a change made somewhere else", () => {
  it("leaves a change on the screen when it was drawn before the change was written", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    await at.reply(writtenAt(7));

    saves.pageArrived(6);
    expect(onScreen(saves)).toEqual(["zoo"]);
    expect(saves.state().saved).toBe(0);

    saves.pageArrived(7);
    expect(onScreen(saves)).toEqual([]);
    expect(saves.state().saved).toBe(1);
  });

  it("lets a change go when it was drawn after, whoever it was drawn for", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    await at.reply(writtenAt(7));

    saves.pageArrived(9);
    expect(onScreen(saves)).toEqual([]);
  });

  it("does not let the next change go out ahead of the page that holds the last", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(added("park"), () => at.take("park"));
    await at.reply(writtenAt(7));

    saves.pageArrived(6);
    expect(at.sent).toEqual(["zoo"]);
    saves.pageArrived(7);
    expect(at.sent).toEqual(["zoo", "park"]);
  });

  it("lets go only of what it holds, when two changes were written at different counts", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.save(() => at.take("end"));
    void saves.show(added("park"), () => at.take("park"));
    await at.reply(writtenAt(4));
    await at.reply(writtenAt(5));

    // The park waits for the page drawn from the two before it.
    saves.pageArrived(5);
    expect(onScreen(saves)).toEqual(["park"]);
    expect(at.sent).toEqual(["zoo", "end", "park"]);

    await at.reply(writtenAt(6));
    saves.pageArrived(5);
    expect(onScreen(saves)).toEqual(["park"]);
    saves.pageArrived(6);
    expect(onScreen(saves)).toEqual([]);
  });
});

describe("whether the line is settled", () => {
  it("is with nothing on it", () => {
    expect(createSaves().state().settled).toBe(true);
  });

  it("is not while a change waits, is at the server, or has its page still to come", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(added("park"), () => at.take("park"));
    expect(saves.state().settled).toBe(false);

    await at.reply(writtenAt(1));
    expect(saves.state().settled).toBe(false);
    saves.pageArrived(1);
    expect(saves.state().settled).toBe(false);

    await at.reply(writtenAt(2));
    expect(saves.state().settled).toBe(false);
    saves.pageArrived(2);
    expect(saves.state().settled).toBe(true);
  });

  it("is not after a change that was not shown first, until its page has come", async () => {
    const saves = createSaves();
    const at = server();
    void saves.save(() => at.take("end"));
    await at.reply(writtenAt(3));
    expect(saves.state().settled).toBe(false);

    saves.pageArrived(3);
    expect(saves.state().settled).toBe(true);
  });

  it("is once a page that never came has had its time, with the change still shown", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    await at.reply(writtenAt(1));

    await vi.advanceTimersByTimeAsync(4999);
    expect(saves.state().settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(saves.state().settled).toBe(true);
    expect(onScreen(saves)).toEqual(["zoo"]);

    // And the next page to come holds it.
    saves.pageArrived(1);
    expect(onScreen(saves)).toEqual([]);
  });

  it("is not while a stop is in the air", () => {
    const saves = createSaves();
    saves.carrying(true);
    expect(saves.state().settled).toBe(false);
    saves.carrying(false);
    expect(saves.state().settled).toBe(true);
  });

  it("is not while a control's change is kept back", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(stay("b", 90), () => at.take("90"), 700);
    expect(saves.state().settled).toBe(false);
    expect(at.sent).toEqual([]);

    await vi.advanceTimersByTimeAsync(700);
    expect(at.sent).toEqual(["90"]);
    await at.reply(writtenAt(1));
    saves.pageArrived(1);
    expect(saves.state().settled).toBe(true);
  });
});

describe("what nobody has answered yet", () => {
  it("is every change shown that waits or is at the server, and none that is written", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(stay("zoo", 90), () => at.take("90"));
    void saves.save(() => at.take("end"));
    expect(unanswered(saves)).toEqual(["zoo", "stay"]);

    await at.reply(writtenAt(1));
    expect(unanswered(saves)).toEqual(["stay"]);
    expect(onScreen(saves)).toEqual(["zoo", "zoo for 90"]);
  });

  it("is the same list until it changes", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    const before = saves.state().unanswered;
    void saves.save(() => at.take("end"));
    expect(saves.state().unanswered).toBe(before);

    await at.reply(writtenAt(1));
    expect(saves.state().unanswered).not.toBe(before);
    expect(saves.state().unanswered).toEqual([]);
  });
});

describe("a note written over and over", () => {
  it("goes out at once, and then as the last it was written", async () => {
    const saves = createSaves();
    const at = server();
    const asked = ["Bring hats", "Bring hats and water", null].map((words) =>
      saves.show(note("b", words), () => at.take(words ?? "none")),
    );

    expect(at.sent).toEqual(["Bring hats"]);
    expect(onScreen(saves)).toEqual(["b says Bring hats", "b says nothing"]);

    await at.reply();
    saves.pageArrived();
    expect(at.sent).toEqual(["Bring hats", "none"]);

    await at.reply();
    expect(await Promise.all(asked)).toEqual([DONE, DONE, DONE]);
  });

  it("goes with the stop when the stop is taken off before it is sent", async () => {
    const saves = createSaves();
    const at = server();
    void saves.show(added("zoo"), () => at.take("zoo"));
    void saves.show(note("zoo", "Bring hats"), () => at.take("note"));
    void saves.show(removed("zoo"), () => at.take("off"));

    expect(onScreen(saves)).toEqual(["zoo", "no zoo"]);
  });
});
