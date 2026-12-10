import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DayOrder } from "@/core/model/stop-order";
import type { EditOutcome } from "../day-actions";
import type { Saves } from "./saves";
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

/** What is on the screen ahead of the server: a stop by its name, an order as its stops. */
function onScreen(saves: Saves): readonly string[] {
  return saves
    .state()
    .unsaved.map((change) =>
      change.kind === "added"
        ? change.stop.id
        : change.orders.map(({ dayId, stopIds }) => `${dayId}:${stopIds.join("")}`).join(" "),
    );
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
    const outcome = saves.save(() => at.take("zoo"), added("zoo"));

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
    const heard = saves
      .save(() => at.take("zoo"), added("zoo"))
      .then((outcome) => ({ outcome, screen: onScreen(saves) }));

    await at.reply(REFUSED);
    expect(await heard).toEqual({ outcome: REFUSED, screen: [] });
    expect(saves.state().saved).toBe(0);
  });

  it("is off the screen when the connection goes, and whoever asked is told", async () => {
    const saves = createSaves();
    const at = server();
    const heard = expect(saves.save(() => at.take("zoo"), added("zoo"))).rejects.toThrow(
      "The connection went.",
    );
    const next = saves.save(() => at.take("park"), added("park"));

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
    void saves.save(() => at.take("zoo"), added("zoo"));
    void saves.save(() => at.take("park"), added("park"));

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
    void saves.save(() => at.take("zoo"), added("zoo"));
    await at.reply();
    void saves.save(() => at.take("park"), added("park"));

    expect(at.sent).toEqual(["zoo"]);
    saves.pageArrived();
    expect(at.sent).toEqual(["zoo", "park"]);
  });

  it("do not wait for ever for a page that never comes", async () => {
    const saves = createSaves();
    const at = server();
    void saves.save(() => at.take("zoo"), added("zoo"));
    void saves.save(() => at.take("park"), added("park"));

    await at.reply();
    await vi.advanceTimersByTimeAsync(4999);
    expect(at.sent).toEqual(["zoo"]);
    await vi.advanceTimersByTimeAsync(1);
    expect(at.sent).toEqual(["zoo", "park"]);
  });

  it("do not wait for a page while somebody is watching a control for an answer", async () => {
    const saves = createSaves();
    const at = server();
    void saves.save(() => at.take("zoo"), added("zoo"));
    void saves.save(() => at.take("park"), added("park"));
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
    void saves.save(() => at.take("zoo"), added("zoo"));
    void saves.save(() => at.take("park"), added("park"));

    await at.reply(REFUSED);
    expect(at.sent).toEqual(["zoo", "park"]);
    expect(onScreen(saves)).toEqual(["park"]);
  });

  it("are said to be unsent until the last has gone out", async () => {
    const saves = createSaves();
    const at = server();
    void saves.save(() => at.take("zoo"), added("zoo"));
    expect(saves.state().unsent).toBe(false);

    void saves.save(() => at.take("park"), added("park"));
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
    void saves.save(() => at.take("zoo"), added("z"));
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

    void saves.save(() => at.take("zoo"), added("zoo"));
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
