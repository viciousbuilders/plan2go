import { useSyncExternalStore } from "react";
import type { HomeScreenWay } from "./home-screen";
import { homeScreenSystem, homeScreenWay, NO_HOME_SCREEN } from "./home-screen";

/**
 * Chrome's offer to install the page, made with an event of its own that
 * TypeScript's DOM does not name, being Chrome's: a press calls its dialog up,
 * and the answer comes after.
 */
interface InstallOffer extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ readonly outcome: "accepted" | "dismissed" }>;
}

function isInstallOffer(event: Event): event is InstallOffer {
  return "prompt" in event && typeof event.prompt === "function" && "userChoice" in event;
}

/*
 * What the page has heard from the browser, kept here rather than in a
 * component: Chrome makes its offer once, whenever it decides to, and the row
 * that calls it up is drawn only while the trip's menu is open.
 */
let offer: InstallOffer | null = null;
let installed = false;
/** Chrome would not show its dialog when asked, so its offers are left to it from then on. */
let refused = false;
/** What the row was last told, kept so it is the same answer until something changes. */
let shown: HomeScreenWay | null = null;
const listeners = new Set<() => void>();

function changed(): void {
  shown = null;
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Keeps Chrome's offer for the row, holding back Chrome's own banner for it,
 * only where the row is drawn. On a computer the browser keeps its own ways
 * to install.
 */
function offered(event: Event): void {
  if (
    refused ||
    !isInstallOffer(event) ||
    homeScreenSystem(navigator.userAgent, navigator.maxTouchPoints) !== "android"
  ) {
    return;
  }
  event.preventDefault();
  offer = event;
  changed();
}

function wasInstalled(): void {
  offer = null;
  installed = true;
  changed();
}

/** Calls Chrome's dialog up. An offer is good for one press, whatever is answered. */
function install(): void {
  const asked = offer;
  if (asked === null) {
    return;
  }
  offer = null;
  changed();
  void asked
    .prompt()
    .then(() => asked.userChoice)
    .then(
      (choice) => {
        if (choice.outcome === "accepted") {
          wasInstalled();
        }
      },
      () => {
        // Refused without asking anyone, so the row says where the browser's
        // own menu is instead, and any later offer stays the browser's.
        refused = true;
        changed();
      },
    );
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("beforeinstallprompt", offered);
    window.addEventListener("appinstalled", wasInstalled);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("beforeinstallprompt", offered);
      window.removeEventListener("appinstalled", wasInstalled);
    }
  };
}

function current(): HomeScreenWay {
  shown ??= homeScreenWay({
    userAgent: navigator.userAgent,
    touchPoints: navigator.maxTouchPoints,
    // Safari's own word for it, older than the query and still kept.
    standalone:
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator && navigator.standalone === true),
    installed,
    install: offer === null ? null : install,
  });
  return shown;
}

function hearNothing(): () => void {
  return () => undefined;
}

function nowhere(): HomeScreenWay {
  return NO_HOME_SCREEN;
}

/**
 * How this browser puts the trip on its Home Screen, for the trip's menu.
 *
 * It listens from the moment the page is up, since Chrome makes its offer
 * once and only then. With `offering` false it hears nothing and leaves the
 * browser's own offers alone, for a page with nowhere to put the row. Nothing
 * while drawn on the server, where there is no browser to ask.
 */
export function useHomeScreen(offering: boolean): HomeScreenWay {
  return useSyncExternalStore(
    offering ? subscribe : hearNothing,
    offering ? current : nowhere,
    nowhere,
  );
}
