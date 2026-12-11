import { describe, expect, it } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

/** Every rule's paths of one kind, however the rules are written. */
function paths(kind: "allow" | "disallow"): readonly string[] {
  const { rules } = robots();
  return (Array.isArray(rules) ? rules : [rules]).flatMap((rule) => {
    const value = rule[kind];
    return value === undefined ? [] : Array.isArray(value) ? value : [value];
  });
}

describe("robots", () => {
  it("lets search engines read a trip's pages, whose asking not to be listed is inside them", () => {
    expect(paths("disallow").some((path) => "/t/amber-quay-4k7n2q9mrv".startsWith(path))).toBe(
      false,
    );
  });

  it("keeps them off the routes that spend money each time, but not off a link's picture", () => {
    expect(paths("disallow")).toContain("/api/");
    expect(paths("allow")).toContain("/api/share-image");
  });

  it("points to the sitemap at the live site's address", () => {
    expect(robots().sitemap).toBe("https://plan2go.vietbrosinaus.com/sitemap.xml");
  });
});

describe("sitemap", () => {
  it("lists the front page and the privacy page, and no trip", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toEqual([
      "https://plan2go.vietbrosinaus.com/",
      "https://plan2go.vietbrosinaus.com/privacy",
    ]);
    expect(urls.some((url) => url.includes("/t/"))).toBe(false);
  });
});
