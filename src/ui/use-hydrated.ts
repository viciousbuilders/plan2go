import { useSyncExternalStore } from "react";

/** Nothing to listen to: whether the page has hydrated changes once, and React asks again itself. */
function subscribe(): () => void {
  return () => undefined;
}

/**
 * Whether the page has been taken over in the browser: false while it is drawn
 * on the server and while the browser matches that drawing, true from the
 * render after. For anything that can be otherwise in the browser by then, the
 * connection gone say, which drawn while matching would not match.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
