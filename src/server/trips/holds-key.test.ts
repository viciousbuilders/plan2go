import { describe, expect, it } from "vitest";
import { createEditKey, hashEditKey } from "../ownership/edit-key";
import { holdsKey } from "./holds-key";

const SLUG = "amber-quay-4k7n2q9mrv";
const KEY = createEditKey();

function keeping(hashes: Readonly<Record<string, string>>) {
  return { findEditKeyHash: (slug: string) => Promise.resolve(hashes[slug] ?? null) };
}

describe("holdsKey", () => {
  it("knows the key out of the trip's own edit link", async () => {
    expect(await holdsKey(SLUG, hashEditKey(KEY), keeping({ [SLUG]: hashEditKey(KEY) }))).toBe(
      true,
    );
  });

  it("does not know another trip's key", async () => {
    expect(
      await holdsKey(SLUG, hashEditKey(createEditKey()), keeping({ [SLUG]: hashEditKey(KEY) })),
    ).toBe(false);
  });

  it("knows no key for a trip that is not there", async () => {
    expect(await holdsKey(SLUG, hashEditKey(KEY), keeping({}))).toBe(false);
  });

  it("does not know a hash of the wrong shape", async () => {
    expect(await holdsKey(SLUG, "not-hex", keeping({ [SLUG]: hashEditKey(KEY) }))).toBe(false);
  });
});
