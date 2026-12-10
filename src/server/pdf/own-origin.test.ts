import { describe, expect, it } from "vitest";
import { ownOrigin } from "./own-origin";

/** Where somebody would like our browser to go. */
const ASKED_AT = "http://169.254.169.254";

describe("ownOrigin", () => {
  it("is the live site's own domain in production, wherever the request says it came", () => {
    expect(
      ownOrigin(
        {
          VERCEL_ENV: "production",
          VERCEL_PROJECT_PRODUCTION_URL: "plan2go.example",
          VERCEL_URL: "plan2go-abc123.vercel.app",
        },
        ASKED_AT,
      ),
    ).toBe("https://plan2go.example");
  });

  it("is the address a preview was given", () => {
    expect(
      ownOrigin(
        {
          VERCEL_ENV: "preview",
          VERCEL_PROJECT_PRODUCTION_URL: "plan2go.example",
          VERCEL_URL: "plan2go-abc123.vercel.app",
        },
        ASKED_AT,
      ),
    ).toBe("https://plan2go-abc123.vercel.app");
  });

  it("is this machine, on the port Next took, anywhere else", () => {
    expect(ownOrigin({ PORT: "3107" }, ASKED_AT)).toBe("http://localhost:3107");
  });

  it("believes the request only where Vercel says nothing about itself", () => {
    expect(ownOrigin({}, "https://plan2go.example")).toBe("https://plan2go.example");
  });
});
