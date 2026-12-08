import { describe, expect, it } from "vitest";
import { formatDateRange, formatDateRangeInWords, formatTripDates } from "./date-range";

describe("formatDateRange", () => {
  it("writes the month once when both ends share it", () => {
    expect(formatDateRange("2026-09-19", "2026-09-23")).toBe("19 - 23 Sept");
  });

  it("names both months across the end of one", () => {
    expect(formatDateRange("2026-09-30", "2026-10-02")).toBe("30 Sept - 2 Oct");
  });

  it("names both years across the end of one", () => {
    expect(formatDateRange("2026-12-30", "2027-01-02")).toBe("30 Dec 2026 - 2 Jan 2027");
  });

  it("says a trip of one day once", () => {
    expect(formatDateRange("2026-10-10", "2026-10-10")).toBe("10 Oct");
  });

  it("never writes an en or em dash", () => {
    const ranges = [
      formatDateRange("2026-09-19", "2026-09-23"),
      formatDateRange("2026-09-30", "2026-10-02"),
      formatDateRange("2026-12-30", "2027-01-02"),
    ];
    for (const range of ranges) {
      expect(range).not.toMatch(/[\u2013\u2014]/);
    }
  });
});

describe("formatDateRangeInWords", () => {
  it("writes the month once, in full, when both ends share it", () => {
    expect(formatDateRangeInWords("2027-03-03", "2027-03-06")).toBe("3 to 6 March");
  });

  it("names both months across the end of one", () => {
    expect(formatDateRangeInWords("2026-09-30", "2026-10-02")).toBe("30 September to 2 October");
  });

  it("names both years across the end of one", () => {
    expect(formatDateRangeInWords("2026-12-30", "2027-01-02")).toBe(
      "30 December 2026 to 2 January 2027",
    );
  });

  it("says a trip of one day once", () => {
    expect(formatDateRangeInWords("2026-10-10", "2026-10-10")).toBe("10 October");
  });
});

describe("formatTripDates", () => {
  it("counts both ends of the trip", () => {
    expect(formatTripDates("2026-10-10", "2026-10-14")).toBe("10 - 14 Oct · 5 days");
  });

  it("says a trip of one day in the singular", () => {
    expect(formatTripDates("2026-10-10", "2026-10-10")).toBe("10 Oct · 1 day");
  });

  it("counts across the end of a month", () => {
    expect(formatTripDates("2026-09-29", "2026-10-02")).toBe("29 Sept - 2 Oct · 4 days");
  });

  it("gives no count for a range that runs backwards", () => {
    expect(formatTripDates("2026-10-14", "2026-10-10")).toBe(
      formatDateRange("2026-10-14", "2026-10-10"),
    );
  });
});
