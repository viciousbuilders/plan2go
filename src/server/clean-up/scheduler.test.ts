import { describe, expect, it } from "vitest";
import { isScheduler } from "./scheduler";

const SECRET = "3f9c1a7be2d84d60a1c5";

describe("isScheduler", () => {
  it("knows the scheduler by the secret it carries", () => {
    expect(isScheduler(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("turns away anyone else", () => {
    expect(isScheduler(null, SECRET)).toBe(false);
    expect(isScheduler("", SECRET)).toBe(false);
    expect(isScheduler(SECRET, SECRET)).toBe(false);
    expect(isScheduler(`Bearer ${SECRET}x`, SECRET)).toBe(false);
  });

  it("turns everyone away while no secret is set, an empty one included", () => {
    expect(isScheduler("Bearer undefined", undefined)).toBe(false);
    expect(isScheduler("Bearer ", "")).toBe(false);
    expect(isScheduler("Bearer  ", " ")).toBe(false);
  });
});
