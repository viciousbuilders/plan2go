import { describe, expect, it } from "vitest";
import type { HomeScreenSetting } from "./home-screen";
import { homeScreenSystem, homeScreenWay, NO_HOME_SCREEN } from "./home-screen";

/** What each browser says it is, as it says it. */
const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1";
/** An iPad asking for desk pages, as it does by default, says it is a Mac. */
const IPAD_AS_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const WINDOWS_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

const install = (): void => undefined;

function setting(over: Partial<HomeScreenSetting>): HomeScreenSetting {
  return {
    userAgent: IPHONE_SAFARI,
    touchPoints: 5,
    standalone: false,
    installed: false,
    install: null,
    ...over,
  };
}

describe("homeScreenSystem", () => {
  it("finds an iPhone in Safari or in any other browser on it", () => {
    expect(homeScreenSystem(IPHONE_SAFARI, 5)).toBe("ios");
    expect(homeScreenSystem(IPHONE_CHROME, 5)).toBe("ios");
  });

  it("tells an iPad asking for desk pages from a Mac by its touch screen", () => {
    expect(homeScreenSystem(IPAD_AS_MAC, 5)).toBe("ios");
    expect(homeScreenSystem(IPAD_AS_MAC, 0)).toBeNull();
  });

  it("finds Android, and no Home Screen on a computer", () => {
    expect(homeScreenSystem(ANDROID_CHROME, 5)).toBe("android");
    expect(homeScreenSystem(WINDOWS_CHROME, 0)).toBeNull();
    expect(homeScreenSystem(WINDOWS_CHROME, 10)).toBeNull();
  });
});

describe("homeScreenWay", () => {
  it("gives an iPhone the steps, since only its Share menu adds a page", () => {
    expect(homeScreenWay(setting({}))).toEqual({ kind: "steps", system: "ios" });
  });

  it("gives Android the browser's offer while there is one, and the steps without", () => {
    expect(homeScreenWay(setting({ userAgent: ANDROID_CHROME, install }))).toEqual({
      kind: "offer",
      install,
    });
    expect(homeScreenWay(setting({ userAgent: ANDROID_CHROME }))).toEqual({
      kind: "steps",
      system: "android",
    });
  });

  it("offers nothing on a computer, even where its browser would install", () => {
    expect(homeScreenWay(setting({ userAgent: WINDOWS_CHROME, touchPoints: 0, install }))).toBe(
      NO_HOME_SCREEN,
    );
  });

  it("offers nothing once the page is on the Home Screen", () => {
    expect(homeScreenWay(setting({ standalone: true }))).toBe(NO_HOME_SCREEN);
    expect(homeScreenWay(setting({ userAgent: ANDROID_CHROME, installed: true }))).toBe(
      NO_HOME_SCREEN,
    );
  });
});
