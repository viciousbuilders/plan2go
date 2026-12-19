import { describe, expect, it } from "vitest";
import { mapsScriptUrl } from "./load-google-maps";

describe("mapsScriptUrl", () => {
  it("has Google told the site and never the page, whose address can be an editing link", () => {
    const asked = new URL(mapsScriptUrl("browser-key"));

    expect(asked.searchParams.get("auth_referrer_policy")).toBe("origin");
  });

  it("asks for the map under the key it is given", () => {
    const asked = new URL(mapsScriptUrl("browser-key"));

    expect(asked.origin + asked.pathname).toBe("https://maps.googleapis.com/maps/api/js");
    expect(asked.searchParams.get("key")).toBe("browser-key");
  });
});
