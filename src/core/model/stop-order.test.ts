import { describe, expect, it } from "vitest";
import type { DayOrder } from "./stop-order";
import { ordersAfterMove, withStopOrders } from "./stop-order";

interface Day {
  readonly id: string;
  readonly stops: readonly { readonly id: string }[];
}

function day(id: string, stopIds: string): Day {
  return { id, stops: [...stopIds].map((stopId) => ({ id: stopId })) };
}

/** Each day as its name and its stops in order: "one abc". */
function read(days: readonly Day[]): readonly string[] {
  return days.map(({ id, stops }) => `${id} ${stops.map((stop) => stop.id).join("")}`);
}

const DAYS = [day("one", "abcd"), day("two", "ef"), day("three", "")];

describe("ordersAfterMove", () => {
  it("puts a stop carried down its day in the place it was let go on", () => {
    expect(ordersAfterMove(DAYS, { stopId: "a", dayId: "one", toPosition: 2 })).toEqual([
      { dayId: "one", stopIds: ["b", "c", "a", "d"] },
    ]);
  });

  it("puts a stop carried up its day in the place it was let go on", () => {
    expect(ordersAfterMove(DAYS, { stopId: "d", dayId: "one", toPosition: 1 })).toEqual([
      { dayId: "one", stopIds: ["a", "d", "b", "c"] },
    ]);
  });

  it("gives both days' orders for a stop taken to another day", () => {
    expect(ordersAfterMove(DAYS, { stopId: "b", dayId: "two", toPosition: 1 })).toEqual([
      { dayId: "one", stopIds: ["a", "c", "d"] },
      { dayId: "two", stopIds: ["e", "b", "f"] },
    ]);
  });

  it("takes a place past either end of the day as the nearest one in it", () => {
    expect(ordersAfterMove(DAYS, { stopId: "a", dayId: "one", toPosition: 99 })).toEqual([
      { dayId: "one", stopIds: ["b", "c", "d", "a"] },
    ]);
    expect(ordersAfterMove(DAYS, { stopId: "c", dayId: "one", toPosition: -1 })).toEqual([
      { dayId: "one", stopIds: ["c", "a", "b", "d"] },
    ]);
    expect(ordersAfterMove(DAYS, { stopId: "a", dayId: "three", toPosition: 5 })[1]).toEqual({
      dayId: "three",
      stopIds: ["a"],
    });
  });

  it("is nothing for a stop or a day that is not there", () => {
    expect(ordersAfterMove(DAYS, { stopId: "z", dayId: "one", toPosition: 0 })).toEqual([]);
    expect(ordersAfterMove(DAYS, { stopId: "a", dayId: "nine", toPosition: 0 })).toEqual([]);
  });
});

describe("withStopOrders", () => {
  const moved: readonly DayOrder[] = [
    { dayId: "one", stopIds: ["d", "a", "c"] },
    { dayId: "two", stopIds: ["e", "b", "f"] },
  ];

  it("puts each day named in its order, stops going from one to another", () => {
    expect(read(withStopOrders(DAYS, moved))).toEqual(["one dac", "two ebf", "three "]);
  });

  it("comes to the same thing done again", () => {
    const once = withStopOrders(DAYS, moved);
    expect(withStopOrders(once, moved)).toBe(once);
  });

  it("leaves a day that does not change as the same day", () => {
    const arranged = withStopOrders(DAYS, [
      { dayId: "one", stopIds: ["b", "a", "c", "d"] },
      { dayId: "two", stopIds: ["e", "f"] },
    ]);
    expect(arranged[1]).toBe(DAYS[1]);
    expect(arranged[2]).toBe(DAYS[2]);
  });

  it("keeps a stop no order names on its day, after the ones that are", () => {
    const since = [day("one", "abcdx"), day("two", "ef")];
    expect(read(withStopOrders(since, [{ dayId: "one", stopIds: ["d", "c", "b", "a"] }]))).toEqual([
      "one dcbax",
      "two ef",
    ]);
  });

  it("passes over a stop that has gone, or has left for a day no order names", () => {
    const since = [day("one", "acd"), day("two", "efb")];
    expect(read(withStopOrders(since, [{ dayId: "one", stopIds: ["d", "b", "a", "c"] }]))).toEqual([
      "one dac",
      "two efb",
    ]);
  });

  it("puts a stop named twice on the day once", () => {
    expect(read(withStopOrders(DAYS, [{ dayId: "two", stopIds: ["f", "f", "e"] }]))).toEqual([
      "one abcd",
      "two fe",
      "three ",
    ]);
  });
});
