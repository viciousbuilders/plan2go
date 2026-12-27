/**
 * Whether this browser can put the page on a Home Screen, and how.
 *
 * An iPhone or an iPad adds a page only from its browser's own Share menu.
 * Apple gives a page no way to ask for that, so all a page can do there is say
 * where the button is. An Android browser has it in its own menu too, and
 * Chrome may also hand the page its offer to install, which a press on the
 * page can then call up as Chrome's own dialog. A computer has no Home Screen,
 * and a page opened from one is on it already.
 */

/** Whose menu the steps are for: an iPhone or iPad's, or an Android browser's. */
export type HomeScreenSystem = "ios" | "android";

export type HomeScreenWay =
  /** Nowhere to add it, or added already. */
  | { readonly kind: "none" }
  /** Only the browser's own menu adds it, so the page says where that is. */
  | { readonly kind: "steps"; readonly system: HomeScreenSystem }
  /** The browser's offer to install, called up by a press. */
  | { readonly kind: "offer"; readonly install: () => void };

export interface HomeScreenSetting {
  readonly userAgent: string;
  /**
   * How many touches the screen takes at once. An iPad asks for desk pages
   * under a Mac's name, and this is how the two are told apart, since no Mac
   * has a touch screen.
   */
  readonly touchPoints: number;
  /** Opened from the Home Screen already, as an app of its own. */
  readonly standalone: boolean;
  /** Installed from this page a moment ago, through the browser's own offer. */
  readonly installed: boolean;
  /** The browser's offer, kept from when it was made, or null while there is none. */
  readonly install: (() => void) | null;
}

export const NO_HOME_SCREEN: HomeScreenWay = { kind: "none" };

/** Whose Home Screen this browser is on, or null for a computer. */
export function homeScreenSystem(userAgent: string, touchPoints: number): HomeScreenSystem | null {
  if (/iPhone|iPad|iPod/.test(userAgent)) {
    return "ios";
  }
  if (/Macintosh/.test(userAgent) && touchPoints > 1) {
    return "ios";
  }
  if (/Android/.test(userAgent)) {
    return "android";
  }
  return null;
}

/** What the page can offer this browser to put it on the Home Screen. */
export function homeScreenWay(setting: HomeScreenSetting): HomeScreenWay {
  if (setting.standalone || setting.installed) {
    return NO_HOME_SCREEN;
  }
  const system = homeScreenSystem(setting.userAgent, setting.touchPoints);
  if (system === null) {
    return NO_HOME_SCREEN;
  }
  return setting.install === null
    ? { kind: "steps", system }
    : { kind: "offer", install: setting.install };
}
