import type { ReactNode } from "react";

/** Said where the map would be when it could not be loaded. */
export const MAP_NOT_LOADED =
  "Could not load the map. Your stops are saved, reload the page to try again.";

/**
 * Words in the map's place, in the middle of its ground: why there is no map.
 * Kept apart from the map itself, which is fetched only once it is wanted, so
 * the page can say this when the map's own code is what did not arrive.
 */
export function MapNotice({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-paper-sunken p-6">
      <p className="max-w-[36ch] text-center text-body text-ink-muted">{children}</p>
    </div>
  );
}
