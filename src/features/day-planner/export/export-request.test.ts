import { describe, expect, it } from "vitest";
import type { DayPlan } from "@/core/model/day";
import type { Stop } from "@/core/model/stop";
import { DEFAULT_EXPORT, isPrinted } from "./export-request";

const MARKET: Stop = {
  id: "market",
  place: {
    id: "market",
    providerPlaceId: null,
    name: "Market",
    address: null,
    position: { lat: -34.9, lng: 138.6 },
    openingHours: null,
  },
  stayMinutes: 60,
  travelMode: "walk",
  note: null,
};

function day(id: string, stops: readonly Stop[]): DayPlan {
  return {
    id,
    date: "2026-10-12",
    timeZone: "Australia/Adelaide",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 9 * 60,
    stops,
    endTravelMode: "walk",
    city: null,
  };
}

describe("isPrinted", () => {
  const request = { ...DEFAULT_EXPORT, dayIds: ["planned", "empty", "planned", "gone"] };

  it("prints a day asked for that has something on it, once however often it is named", () => {
    const trip = [day("planned", [MARKET]), day("empty", []), day("other", [MARKET])];

    expect(trip.filter((each) => isPrinted(each, request)).map((each) => each.id)).toEqual([
      "planned",
    ]);
  });
});
