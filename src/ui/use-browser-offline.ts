import { useSyncExternalStore } from "react";

function subscribe(changed: () => void): () => void {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
  };
}

/**
 * Whether the browser says it has no network at all, as it does with the
 * phone in flight mode or the cable out. A browser that says it has one may
 * still be unable to reach anything, so this can only say the connection is
 * down, never that it is up. Never while drawn on the server, where there is
 * no browser to ask.
 */
export function useBrowserOffline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );
}
