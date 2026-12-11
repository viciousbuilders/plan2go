import { describe, expect, it } from "vitest";
import type { DayCity, DayPlan } from "@/core/model/day";
import type { Trip } from "@/core/model/trip";
import { UNTITLED } from "@/server/trips/create-trip";
import { shareImagePath, sharePreview } from "./share-preview";

function city(name: string, color: number): DayCity {
  return { providerPlaceId: name.toLowerCase(), name, position: { lat: 0, lng: 0 }, color };
}

const tokyo = city("Tokyo", 0);
const kyoto = city("Kyoto", 1);
const osaka = city("Osaka", 2);
const nara = city("Nara", 3);
const kobe = city("Kobe", 4);
const hiroshima = city("Hiroshima", 5);

function day(date: string, at: DayCity | null): DayPlan {
  return {
    id: date,
    date,
    timeZone: "Asia/Tokyo",
    label: null,
    start: null,
    end: null,
    startAtMinutes: 540,
    stops: [],
    endTravelMode: "walk",
    city: at,
  };
}

function trip(title: string, days: readonly DayPlan[]): Trip {
  return {
    id: "trip",
    slug: "teal-pier-23456789ab",
    title,
    timeZone: "Asia/Tokyo",
    userId: null,
    centre: null,
    cityName: null,
    days,
    revision: 0,
  };
}

/** Four days in March, in the cities given, one after another. */
function march(...cities: (DayCity | null)[]): DayPlan[] {
  return cities.map((at, index) => day(`2027-03-0${String(index + 3)}`, at));
}

describe("sharePreview", () => {
  it("says how long, where and when in one sentence", () => {
    const preview = sharePreview(trip("Tokyo with the kids", march(tokyo, tokyo, tokyo, tokyo)));
    expect(preview.sentence).toBe("4 days in Tokyo, 3 to 6 March");
    expect(preview.headline).toBe("Tokyo with the kids");
    expect(preview.what).toBe("4 days in Tokyo");
    expect(preview.when).toBe("3 to 6 March");
    expect(preview.alt).toBe("Tokyo with the kids: 4 days in Tokyo, 3 to 6 March");
  });

  it("heads an untitled trip with what it is, and says it once", () => {
    const preview = sharePreview(trip(UNTITLED, march(tokyo, tokyo, tokyo, tokyo)));
    expect(preview.headline).toBe("4 days in Tokyo");
    expect(preview.what).toBeNull();
    expect(preview.when).toBe("3 to 6 March");
    expect(preview.alt).toBe("4 days in Tokyo, 3 to 6 March");
  });

  it("names every city in the order the trip reaches it", () => {
    expect(sharePreview(trip("Japan", march(tokyo, kyoto))).sentence).toBe(
      "2 days in Tokyo and Kyoto, 3 to 4 March",
    );
    expect(sharePreview(trip("Japan", march(tokyo, kyoto, osaka, kyoto))).sentence).toBe(
      "4 days in Tokyo, Kyoto and Osaka, 3 to 6 March",
    );
    expect(sharePreview(trip("Japan", march(tokyo, kyoto, osaka, nara))).sentence).toBe(
      "4 days in Tokyo, Kyoto, Osaka and Nara, 3 to 6 March",
    );
  });

  it("counts the cities past three when there are more than four", () => {
    const preview = sharePreview(trip("Japan", march(tokyo, kyoto, osaka, nara, kobe, hiroshima)));
    expect(preview.sentence).toBe("6 days in Tokyo, Kyoto, Osaka and 3 more cities, 3 to 8 March");
  });

  it("leaves the city out of a trip that has none", () => {
    expect(sharePreview(trip("Away", [day("2027-03-03", null)])).sentence).toBe("1 day, 3 March");
  });

  it("changes its version when the picture would change, and only then", () => {
    const named = sharePreview(trip("Tokyo with the kids", march(tokyo, tokyo)));
    expect(sharePreview(trip("Tokyo with the kids", march(tokyo, tokyo))).version).toBe(named.version);
    expect(sharePreview(trip("Tokyo again", march(tokyo, tokyo))).version).not.toBe(named.version);
    expect(sharePreview(trip("Tokyo with the kids", march(tokyo, tokyo, tokyo))).version).not.toBe(
      named.version,
    );
    expect(sharePreview(trip("Tokyo with the kids", march(tokyo, kyoto))).version).not.toBe(
      named.version,
    );
  });
});

describe("shareImagePath", () => {
  it("carries the slug and the version, and nothing that edits the trip", () => {
    expect(shareImagePath("teal-pier-23456789ab", "abc123")).toBe(
      "/api/share-image?slug=teal-pier-23456789ab&v=abc123",
    );
  });
});
