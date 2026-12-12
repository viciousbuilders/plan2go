"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useOffline } from "next/offline";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { flushSync } from "react-dom";
import type { DayId, DayPlan } from "@/core/model/day";
import { MAX_STOPS_PER_DAY } from "@/core/model/day";
import { MAX_TRIP_DAYS } from "@/core/model/trip";
import { daysBetween } from "@/core/time/zoned";
import type { LatLng, Place } from "@/core/model/place";
import type { DayOrder, StopMove } from "@/core/model/stop-order";
import { ordersAfterMove, withStopOrders } from "@/core/model/stop-order";
import type { PlannedDay } from "@/features/day-planner/compute-trip";
import type { Answer, EditOutcome } from "@/features/day-planner/day-actions";
import type { EndpointRef } from "@/features/day-planner/day-itinerary";
import { ENDS, endSearchWords } from "@/features/day-planner/day-ends";
import { arrangedDays, swappedOrder } from "@/features/day-planner/day-order";
import { DayPlanner } from "@/features/day-planner/day-planner";
import { PlaceSearch } from "@/features/place-search/place-search";
import { DayTabs } from "@/features/day-planner/day-tabs";
import type { Picked } from "@/features/day-planner/phone/map-day";
import { MapDay } from "@/features/day-planner/phone/map-day";
import { EndDetails } from "@/features/day-planner/phone/end-details";
import { STAY_WRITTEN_AFTER_MS, StopDetails } from "@/features/day-planner/phone/stop-details";
import type { DayMapSources } from "@/features/day-planner/export/day-map-source";
import type { ExportRequest } from "@/features/day-planner/export/export-request";
import { DEFAULT_EXPORT } from "@/features/day-planner/export/export-request";
import { PaneHandle } from "./pane-handle";
import { PrintedTrip } from "@/features/day-planner/export/printed-trip";
import { keepChanges, keptChanges, tabStore } from "@/features/day-planner/unsaved/kept-changes";
import type { ShownChange } from "@/features/day-planner/unsaved/saves";
import { createSaves } from "@/features/day-planner/unsaved/saves";
import type {
  ChosenPlace,
  DayEnd,
  ShownDay,
  UnsavedChange,
} from "@/features/day-planner/unsaved/shown-days";
import {
  addedStop,
  endsAt,
  movedToCity,
  newDates,
  placedEnd,
  placedStops,
  roadsOf,
  sameOnTheMap,
  samePlaces,
  setEnd,
  shownDays,
  shownTitle,
} from "@/features/day-planner/unsaved/shown-days";
import { placesOnTheTrip } from "@/features/place-search/places-on-the-trip";
import { searchBias } from "@/features/place-search/search-bias";
import { citiesOf } from "@/core/model/day-city";
import { TripMenu, useMenuPages } from "@/features/trip-settings/trip-menu";
import { TripExport } from "@/features/day-planner/export/trip-export";
import { EditTrip } from "@/features/trip-settings/edit-trip";
import { ShareLinks } from "@/features/trip-settings/share-links";
import { PlaceSheet, SHEET_REACH } from "@/features/place-details/place-sheet";
import type { RefusedChange } from "@/features/trip-settings/refused-note";
import { RefusedNote } from "@/features/trip-settings/refused-note";
import { SavedNote } from "@/features/trip-settings/saved-note";
import { TripActions } from "@/features/trip-settings/trip-actions";
import type { TripSettingsOutcome } from "@/features/trip-settings/trip-settings";
import { TripSettings } from "@/features/trip-settings/trip-settings";
import { tripTitleSchema } from "@/server/trips/trip-settings-input";
import { MAP_NOT_LOADED, MapNotice } from "@/features/trip-map/map-notice";
import { Contained } from "@/ui/contained";
import { useBrowserOffline } from "@/ui/use-browser-offline";
import { useHydrated } from "@/ui/use-hydrated";
import { holdKeyboard } from "@/ui/keyboard-stand-in";
import { addDayAction } from "./add-day-action";
import { addStopAction } from "./add-stop-action";
import { carriedRefusal, carryRefusal, dropCarriedRefusal } from "./carried-refusal";
import { clearDayAction } from "./clear-day-action";
import { DAY_FULL_FOR_PLACE, DAY_FULL_FOR_STOP, TRIP_FULL } from "./day-full";
import { deleteDayAction } from "./delete-day-action";
import type { DeleteTripAnswer } from "./delete-trip-action";
import { deleteTripAction } from "./delete-trip-action";
import {
  arrangeStopsAction,
  removeStopAction,
  setStopNoteAction,
  setStopStayAction,
} from "./edit-stop-actions";
import { renameTripAction } from "./rename-trip-action";
import { setDayCityAction } from "./set-day-city-action";
import { setDayEndpointAction } from "./set-day-endpoint-action";
import { setDayStartAction } from "./set-day-start-action";
import { setLegModeAction } from "./set-leg-mode-action";
import { setTripDatesAction } from "./set-trip-dates-action";
import { swapDaysAction } from "./swap-days-action";
import { useTripWatch } from "./use-trip-watch";
import type { View } from "./view-tabs";
import { VIEWS, ViewTabs } from "./view-tabs";

/**
 * Tailwind's lg, from which the planner is two panes side by side. Under it
 * the planner is a phone's: one view at a time, with the bar of views at the
 * foot of the window.
 */
const WIDE_WINDOW = "(min-width: 1024px)";

/** Whether the window is a phone's, asked at the moment something is pressed. */
function narrowWindow(): boolean {
  return !window.matchMedia(WIDE_WINDOW).matches;
}

/**
 * Whether a phone's views can slide from one to the next: the browser has
 * view transitions and the reader has not asked for less motion. Otherwise
 * they change at once.
 */
function viewsCanSlide(): boolean {
  return (
    "startViewTransition" in document &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Fetched when the export is first opened, not with the page. The dialog is a
 * screen of its own, with a preview of every sheet, and most readers of a trip
 * never open it. Its stylesheet is the exception, on the page from the start
 * with the button that opens it (trip-export says why). What is drawn while it
 * arrives is the scrim and frame it will draw itself a moment later, so the
 * click shows the dialog beginning rather than nothing.
 */
const ExportDialog = dynamic(
  async () => {
    const loaded = await import("@/features/day-planner/export/export-dialog");
    return loaded.ExportDialog;
  },
  {
    loading: () => (
      <div className="fixed inset-0 z-50 flex items-stretch justify-center lg:p-7">
        <div aria-hidden="true" className="absolute inset-0 bg-ink/40" />
        <div className="relative w-full max-w-[1120px] bg-paper-raised shadow-lg lg:rounded-panel" />
      </div>
    ),
  },
);

/**
 * The same export as a phone's Export view, a page of its own rather than a
 * dialog, fetched the first time that view is chosen. What is drawn while it
 * arrives is the page's ground, so the view is seen to change at once.
 */
const ExportPage = dynamic(
  async () => {
    const loaded = await import("@/features/day-planner/export/export-dialog");
    return loaded.ExportDialog;
  },
  {
    loading: () => <div className="fixed inset-0 z-20 bg-paper lg:hidden" />,
  },
);

/** Said in the corner when the export's own code did not arrive. */
const EXPORT_NOT_LOADED: RefusedChange = {
  title: "The export did not open",
  words:
    "Part of the page did not load. Check your connection, then reload the page and export again.",
};

/**
 * In the export's place when its code did not arrive: nothing drawn, and the
 * export put away again as it is opened, with why said in the corner, rather
 * than the whole page taken down with it.
 */
function ExportNotOpened({ onGone }: { readonly onGone: () => void }) {
  const gone = useEffectEvent(onGone);
  useEffect(() => {
    gone();
  }, []);
  return null;
}

/** The sheets kept for the browser's own print command carry no map pictures. */
const NO_MAPS: DayMapSources = {};

/** The Maps script reaches for the document as it runs, so it never renders on the server. */
const TripMap = dynamic(
  async () => {
    const loaded = await import("@/features/trip-map/trip-map");
    return loaded.TripMap;
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-paper-sunken">
        <p className="text-meta text-ink-muted">Loading the map.</p>
      </div>
    ),
  },
);

/**
 * What the search on the map is finding a place for: the open day's next
 * stop, or one end of it, which a phone's cards offering an end send it to
 * find.
 */
type Seeking = "stop" | "start" | "end";

/**
 * What the place sheet can be opened on. A stop is named by its id and an end
 * of a day by the day, the end and the place standing there, each of which is
 * enough to find the place again after the trip has been re-read, and to find
 * nothing once it has gone. A candidate is a place chosen from a search and
 * not on the trip yet, so it is carried whole: nothing in the trip could
 * find it again. It carries what the search was finding it for too, so its
 * sheet offers that, whatever the search goes on to find.
 */
type Opened =
  | { readonly kind: "stop"; readonly stopId: string }
  | ({ readonly kind: "endpoint" } & EndpointRef)
  | { readonly kind: "candidate"; readonly place: Place; readonly for: Seeking };

/** Said where a change was asked for when no answer to it ever came. */
const CHANGE_LOST = "Could not save the change. Check your connection and try it again.";

/** The same, for stops moved. */
const MOVE_LOST = "Could not save the move. Check your connection and try it again.";

/** The same, for the trip deleted. */
const DELETE_LOST = "Could not delete the trip. Check your connection and try it again.";

/** What a change is answered with when whatever asked for it went as it was asked. */
const NOWHERE_TO_SAY_IT: Answer = () => false;

/** Nothing still being worked out, the same nothing each time, so the map is not drawn again for it. */
const NONE: ReadonlySet<never> = new Set();

/** What a stop is called and the day it is on, for the words about it, or undefined once it is on none. */
function stopNamed(
  days: readonly PlannedDay[],
  stopId: string,
): { readonly name: string; readonly dayName: string } | undefined {
  for (const [at, { plan }] of days.entries()) {
    const stop = plan.stops.find((one) => one.id === stopId);
    if (stop !== undefined) {
      return { name: stop.place.name, dayName: `Day ${String(at + 1)}` };
    }
  }
  return undefined;
}

/** The place the sheet is open on, or null once what it was opened from has left. */
function placeOpened(days: readonly PlannedDay[], opened: Opened): Place | null {
  if (opened.kind === "candidate") {
    return opened.place;
  }
  if (opened.kind === "stop") {
    return (
      days.flatMap((day) => day.plan.stops).find((stop) => stop.id === opened.stopId)?.place ??
      null
    );
  }
  const end = days.find((day) => day.plan.id === opened.dayId)?.plan[opened.which] ?? null;
  return end !== null && sameEnd(end.place, opened.placeId) ? end.place : null;
}

/**
 * Whether a place standing at an end of a day is the one known by an id taken
 * from it earlier, as the sheet was opened on it or the pointer came onto it.
 * A place set as an end before it is saved goes by its provider's id until it
 * is, and by the trip's own after: the same place either way.
 */
function sameEnd(place: Place, placeId: string): boolean {
  return place.id === placeId || place.providerPlaceId === placeId;
}

/** The id an end of the day now goes by, for one taken from it earlier (see `sameEnd`). */
function endIdNow(day: DayPlan | undefined, placeId: string): string {
  for (const end of [day?.start, day?.end]) {
    if (end !== null && end !== undefined && sameEnd(end.place, placeId)) {
      return end.place.id;
    }
  }
  return placeId;
}

/**
 * Export as a row of the trip's menu. The menu is put away as the dialog
 * opens, rather than left open under it and found still open once the dialog
 * is closed; putting it away hands the focus to the menu's button, and the
 * dialog takes it from there to its own way out. Rendered inside the menu,
 * which is what it puts away.
 */
function MenuExport({
  disabled,
  onOpen,
}: {
  readonly disabled: boolean;
  readonly onOpen: () => void;
}) {
  const menu = useMenuPages();
  return (
    <TripExport
      where="menu"
      disabled={disabled}
      onOpen={() => {
        menu.close();
        onOpen();
      }}
    />
  );
}

/** One sheet per thing opened, so opening another starts it afresh. */
function keyOf(opened: Opened): string {
  switch (opened.kind) {
    case "stop":
      return `stop:${opened.stopId}`;
    case "candidate":
      return `candidate:${opened.for}:${opened.place.id}`;
    case "endpoint":
      return `${opened.which}:${opened.dayId}:${opened.placeId}`;
  }
}

interface TripEditorProps {
  readonly title: string;
  readonly slug: string;
  readonly days: readonly PlannedDay[];
  /** The city the trip is in, where the map opens and a search looks first. */
  readonly centre: LatLng | null;
  /** What that city is called, so the search can name it rather than point. */
  readonly cityName: string | null;
  /**
   * The key out of the edit link, or null for the plain one. It decides both
   * what is offered and what the actions are allowed to do, because it is the
   * same key storage checks. Nothing is remembered between visits: the link is
   * the authority, so the same one works on any device.
   */
  readonly editKey: string | null;
  /** How many times the trip had been changed when this page was drawn (see Trip.revision). */
  readonly revision: number;
}

/**
 * The two panes. Map left and list right on a desktop. On a phone, design 1b
 * of "PlanToGo iPhone": the list is the page, the map is a view of its own over
 * the whole window, and a bar of views floating at the foot of the window goes
 * between them and opens the export. The search is on the map, as the design
 * has it, and "Add a place" goes there with the cursor in the field, as "Add
 * start point" and "Add end point" do to find an end.
 *
 * The selected day is held here because both panes show it and neither feature
 * may reach into the other. It is also the day the search on the map adds to,
 * so choosing a tab on the right changes where the next place lands.
 */
export function TripEditor({
  title: savedTitle,
  slug,
  days: storedDays,
  centre,
  cityName,
  editKey,
  revision,
}: TripEditorProps) {
  /**
   * The days in the order a swap has asked for, while the swap is written:
   * shown at once, everywhere the days are, and let go of when the page drawn
   * from the swap arrives, or when it is refused and the days go back. Null
   * while no swap is waiting.
   */
  const [order, arrange] = useOptimistic<readonly DayId[] | null>(null);
  const [, startArranging] = useTransition();
  /**
   * Every change to the trip goes through here, in the order they were made,
   * and the ones shown before they are saved are kept here until the page
   * drawn from them arrives: a place added or taken off, stops moved, a way
   * chosen and a time set.
   */
  const [saves] = useState(createSaves);
  const { unsaved, saved, unsent, unanswered, pending, settled } = useSyncExternalStore(
    saves.subscribe,
    saves.state,
    saves.state,
  );
  /**
   * Whether the connection is down. A change made meanwhile is shown as ever,
   * and held rather than failed: Next sends it again once the connection is
   * back, which it checks for every few seconds, and the corner says so.
   *
   * Next knows from a request that could not go, and from the browser; the
   * browser is asked here as well, since it is never wrong when it says it has
   * no network. In Safari, Next's own word was lost when the connection went
   * while part of the page was still arriving.
   *
   * Only once the page has hydrated: the page is drawn on the server as online,
   * and Next can hear the connection go, or a request fail, while the browser
   * is still matching that drawing, which then no longer matched.
   */
  const hydrated = useHydrated();
  const nextOffline = useOffline();
  const browserOffline = useBrowserOffline();
  const offline = hydrated && (nextOffline || browserOffline);
  /**
   * The days as the server last drew them. What is printed and exported, and
   * what a search is measured from: the file is made from what is saved, and a
   * place only just added has no position to look near.
   */
  const drawnDays = useMemo(
    () => (order === null ? storedDays : arrangedDays(storedDays, order)),
    [storedDays, order],
  );
  /** The days as they are on the screen, with every change made to them since. */
  const days = useMemo(() => shownDays(drawnDays, unsaved), [drawnDays, unsaved]);
  /**
   * What the trip is called on the screen, a name given to it included while
   * it is saved. The export and the printed sheets go by the name as it is
   * saved, as they go by the days as they are saved: the file is made from
   * what is saved.
   */
  const title = shownTitle(savedTitle, unsaved);
  /**
   * Whether days are being put on the trip or taken off it and that is still
   * to be saved, a day on the end, a day deleted or new dates, which the strip
   * holds its days still for: a swap is sent as the days' places in the trip,
   * and the server does not have those places yet.
   */
  const addingDay = unsaved.some(
    (change) =>
      (change.kind === "day-added" && drawnDays.every((day) => day.plan.id !== change.dayId)) ||
      change.kind === "dates" ||
      change.kind === "day-deleted",
  );
  /**
   * Said as the page is put on the screen rather than after it, so the notice
   * that a change is saved comes with the times it was waiting for, and not a
   * moment ahead of them or behind. With how many times the trip had been
   * changed when the page was drawn, which says which changes it holds.
   */
  useLayoutEffect(() => {
    saves.pageArrived(revision);
  }, [saves, storedDays, revision]);
  /**
   * A change shown and not yet sent is lost if the page goes, and looks as
   * though it was saved. There is one only while another is being saved, or
   * while the connection is down, and closing the page then asks first. One
   * already sent with the connection up is the server's, and is saved whether
   * or not anyone is here to see it. A reload keeps them (see below), and
   * asks all the same, since the browser cannot tell it from closing the tab.
   */
  const losable = unsent || (offline && unanswered.length > 0);
  useEffect(() => {
    if (!losable) {
      return;
    }
    const ask = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", ask);
    return () => {
      window.removeEventListener("beforeunload", ask);
    };
  }, [losable]);
  /**
   * How many times the page has been drawn again for a change made somewhere
   * else, said to a screen reader, which cannot see the day change.
   */
  const [caughtUp, setCaughtUp] = useState(0);
  /**
   * The trip as it is changed somewhere else, by someone else holding a link,
   * in another window, or by an assistant: the page asks every few seconds
   * while somebody is at it whether it is behind, and is drawn again when it
   * is, with whatever is being saved from here still laid over it.
   */
  useTripWatch({
    slug,
    revision,
    settled,
    offline,
    onCaughtUp: () => {
      setCaughtUp((count) => count + 1);
    },
  });
  /**
   * The open day, by its id, so it stays open wherever a swap takes it. Its
   * place stands in for a day not on the page yet, the one being added, and
   * for one gone with the end of a trip made shorter, where the open day is
   * then the nearest. No id as the trip opens, on its first day.
   */
  const [chosen, setChosen] = useState<{ readonly id: DayId | null; readonly index: number }>({
    id: null,
    index: 0,
  });
  /** Whether the map has been opened over the planner beside it, on a desk. */
  const [expanded, setExpanded] = useState(false);
  /** Which view a phone is showing. A desk shows both, and never reads this. */
  const [view, setView] = useState<View>("plan");
  /**
   * The stop, the end of the open day or the leg picked out on a phone's map,
   * by its card or its bead along the map's foot or by its marker: its card
   * takes an edge and its marker is drawn large, or the leg's line is drawn
   * heavier, and pressing the card again opens the place. A desk has the
   * pointer for this, and never sets it.
   */
  const [picked, setPicked] = useState<Picked | null>(null);
  /**
   * What the search is finding a place for. One end of the open day from a
   * phone's card offering it, until that end is set or the search is put
   * away with nothing chosen; the next stop on the day otherwise, and again
   * whenever "Add a place", another day or another view is chosen, or the
   * window is widened to a desk's.
   */
  const [seeking, setSeeking] = useState<Seeking>("stop");
  const chooseDay = (index: number): void => {
    setChosen({ id: days[index]?.plan.id ?? null, index });
    setPicked(null);
    setSeeking("stop");
  };
  const shell = useRef<HTMLElement | null>(null);
  /** The last change taken back with nowhere else left to say so, until it is closed or another is made. */
  /**
   * The corner opens on a deletion turned away after the page had gone on to
   * the front page, which brought the trip back. Never on a page loaded
   * whole, since only the page's own memory carries one.
   */
  const [refused, setRefused] = useState<RefusedChange | null>(() => carriedRefusal(slug));
  useEffect(() => {
    dropCarriedRefusal(slug);
  }, [slug]);
  /**
   * The stop under the pointer, wherever the pointer is. Held here because
   * both panes answer to it and neither may reach into the other: a card and
   * a marker are the same place said twice, and pointing at either should say
   * so in both.
   */
  const [hoveredStopId, setHoveredStopId] = useState<string | null>(null);
  const [hoveredLegIndex, setHoveredLegIndex] = useState<number | null>(null);
  const [hoveredEndpointId, setHoveredEndpointId] = useState<string | null>(null);
  /**
   * What the sheet is open on, to see what its place is like: a stop, from its
   * card or from its marker, or one end of a day, from its row. By the stop or
   * the end rather than the place, because the same place can be on two days
   * and the sheet closes itself when what it was opened from leaves the trip.
   */
  const [opened, setOpened] = useState<Opened | null>(null);
  /**
   * The days as they stood when the stop or the end the sheet is open on was
   * taken off them, which the sheet goes on being drawn from as it slides
   * away. Null the rest of the time, when it is drawn from the days as they are.
   */
  const [leftFrom, setLeftFrom] = useState<readonly ShownDay[] | null>(null);
  /**
   * Where a moving pill in the sheet would take the stop it is open on, while
   * a pointer is on the pill: another day, by its id, or another place in the
   * stop's own day. Two plain values rather than one object, so a pointer
   * moving over the same pill sets them to what they already are and the
   * page is not drawn again for it.
   */
  const [aimedDayId, setAimedDayId] = useState<DayId | null>(null);
  const [aimedPosition, setAimedPosition] = useState<number | null>(null);
  /**
   * Told to go. The sheet slides out and says when it has gone, which is
   * when what it was on is let go of. Held here rather than in the sheet
   * because the way out is not only on the sheet: the cross on the search
   * field is one, and the sheet cannot hear that.
   */
  const [leaving, setLeaving] = useState(false);
  /**
   * Put aside: off the map's edge, to see the map whole, and still open on
   * the same thing. The field keeps the place's name, the map keeps its pin
   * and its view, and a tab at the window's edge brings the sheet back.
   */
  const [aside, setAside] = useState(false);
  /**
   * The last thing done to the trip from the search bar or the sheet, for a
   * reader who cannot see the page change. Held here, where both are, so a
   * place added from its row in the search and one added from its sheet are
   * said the same way, in the one region.
   */
  const [announced, setAnnounced] = useState("");
  /**
   * What had the focus when the sheet opened, a stop's card or an end's row,
   * to hand the keys back to when it goes: Escape closed the sheet with the
   * focus in it, and the focus went with it, out of the page. The first
   * place it opened from only, as the sheet goes from one place to another.
   */
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (opened !== null) {
      return;
    }
    const back = opener.current;
    opener.current = null;
    // Only where the focus went with the sheet: moved on to something else,
    // by a press or by the keys, it stays there.
    const now = document.activeElement;
    if (back?.isConnected === true && (now === null || now === document.body)) {
      back.focus();
    }
  }, [opened]);
  const open = (what: Opened): void => {
    if (opened === null) {
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
    }
    setOpened(what);
    // Wanted, whatever it was doing: on its way out it stays, and put aside
    // it comes back. Set with the ask rather than after it, so a sheet on its
    // way out is seen to stay in the same paint.
    setLeaving(false);
    setAside(false);
    setLeftFrom(null);
  };
  /**
   * Done with the place: the sheet goes, and with it the pin on the map and
   * the name in the field. One put aside is off the map already, and there
   * is nothing to watch go.
   */
  const dismiss = (): void => {
    if (opened === null) {
      return;
    }
    if (aside) {
      setOpened(null);
      setAside(false);
      return;
    }
    setLeaving(true);
  };
  /**
   * What the sheet is open on is being taken off the trip: the sheet goes as it
   * would if it were closed, drawn as it was until it has. One put aside has
   * nothing left to draw.
   */
  const dismissWithIt = (): void => {
    setLeftFrom(aside ? null : days);
    dismiss();
  };
  /**
   * The map pressed beside the sheet: done with a place already on the trip,
   * the same as the cross on the field, since its marker stays on the map and
   * nothing is lost by letting it go. Not a place found in a search, whose pin
   * and name would go with it; not one put aside, which was put there to look
   * at the map; nor one already on its way out, which something else closed.
   * Answers whether the sheet was let go.
   */
  const dismissFromMap = (): boolean => {
    if (opened === null || opened.kind === "candidate" || aside || leaving) {
      return false;
    }
    setLeaving(true);
    return true;
  };
  /**
   * Whether the export dialog is open, on a desk. While it is, its preview is
   * what the printer gets, as a phone's Export view's sheets are while that
   * is up; while neither is, the page keeps the open day as a sheet for the
   * browser's own print command, so the two come out the same way.
   */
  const [exportOpen, setExportOpen] = useState(false);
  /**
   * The search field over the map, for the empty day, the foot of a desk's
   * last card, the card under a phone's last stop and a phone's cards
   * offering an end of the day to send the reader to. Focusing it is what
   * opens its panel, so the reader lands on the city's best known places with
   * the cursor already in the field.
   *
   * A field that already has focus is let go of first. Focusing it again
   * would otherwise be nothing at all: no focus event, so no panel, and the
   * press that came here has already closed the panel by landing outside it.
   * The next place on a desk's last card keeps focus where it is when
   * pressed, so this is the common case there, not a corner: a second press,
   * a press after typing, a press after Escape.
   */
  const searchField = useRef<HTMLInputElement | null>(null);
  const focusSearch = (): void => {
    const field = searchField.current;
    if (field === null) {
      return;
    }
    if (document.activeElement === field) {
      field.blur();
    }
    field.focus();
  };
  /**
   * The same field for one end of the open day, from a phone's card offering
   * it, as "Add a place" goes there for the next stop: the search then says
   * which end it is finding, and its plus sets it. A desk finds an end in a
   * search of its own, under the row offering it.
   *
   * On a phone the field is over the map, which is not the view showing yet,
   * and the map slides in from the right as it does when chosen in the bar
   * (see view-tabs.css), the view on show going out to the left with
   * whatever is over it. A phone brings its keyboard up only for a field
   * focused inside the press itself, and the slide puts the map up a frame
   * after the press: so the keyboard is brought up in the press on a
   * stand-in, and handed to the field once the map is on show. Without the
   * slide the map is put up at once, inside the press, and the field focused
   * there. `alongWith` is told which, for what goes with the change.
   */
  const find = (what: Seeking, alongWith?: (sliding: boolean) => void): void => {
    if (narrowWindow() && view !== "map" && viewsCanSlide()) {
      const letGo = holdKeyboard(searchField.current);
      document.documentElement.dataset.slide = "on";
      document.startViewTransition(() => {
        try {
          flushSync(() => {
            alongWith?.(true);
            setSeeking(what);
            setView("map");
            setPicked(null);
          });
          focusSearch();
        } finally {
          letGo();
        }
      });
      return;
    }
    alongWith?.(false);
    setSeeking(what);
    if (narrowWindow()) {
      flushSync(() => {
        setView("map");
        setPicked(null);
      });
    }
    focusSearch();
  };
  const findPlace = (): void => {
    find("stop");
  };
  /**
   * A view chosen in the bar of views, or the way back to the day from the
   * export, slid to (see view-tabs.css): out of the window the way the bar's
   * pill goes, as a view transition, where the browser has them and the
   * reader has not asked for less motion, and at once otherwise. The search
   * is put away and nothing stays picked out, as when it changed at once.
   * The search's own way to the map slides the same way (see `find`).
   */
  const chooseView = (next: View): void => {
    const change = (): void => {
      setView(next);
      setPicked(null);
      setSeeking("stop");
    };
    const from = VIEWS.findIndex((each) => each.view === view);
    const to = VIEWS.findIndex((each) => each.view === next);
    if (from === to || !viewsCanSlide()) {
      change();
      return;
    }
    document.documentElement.dataset.slide = to > from ? "on" : "back";
    document.startViewTransition(() => {
      flushSync(change);
    });
  };
  /**
   * Another place for an end of a day, from its sheet on a phone, without
   * taking this one off first: the sheet goes, the day the end is on is
   * opened if it is not already, and the search finds that end, as the card
   * offering one sends it to. The place chosen there takes the old one's.
   *
   * Sliding to the map, the sheet goes out with the view it is over, in the
   * picture of the window going out to the left, so it is taken down at once
   * rather than slid out on its own as well.
   */
  const changeEnd = (end: EndpointRef): void => {
    const at = days.findIndex((day) => day.plan.id === end.dayId);
    find(end.which, (sliding) => {
      if (at !== -1) {
        chooseDay(at);
      }
      if (sliding) {
        setOpened(null);
        setLeaving(false);
      } else {
        dismiss();
      }
    });
  };
  /**
   * A window widened past a phone's puts away what only a phone has: a view
   * other than the day's, since a desk shows the map and the day side by side
   * and exports from a dialog.
   */
  useEffect(() => {
    const wide = window.matchMedia(WIDE_WINDOW);
    const widened = (): void => {
      if (wide.matches) {
        setView("plan");
        setSeeking("stop");
      }
    };
    wide.addEventListener("change", widened);
    return () => {
      wide.removeEventListener("change", widened);
    };
  }, []);

  /**
   * A change to the trip, sent when the ones before it have been, and seen once
   * the server has made it: what has to be looked up before it can be drawn, an
   * end of a day or its city, and what cannot be taken back.
   */
  const save = <Outcome extends EditOutcome>(send: () => Promise<Outcome>): Promise<Outcome> => {
    setRefused(null);
    return saves.save(send);
  };
  /**
   * The same, for a control that says a refusal under itself and has no words
   * of its own for the connection going: it is answered as a refusal is. Left
   * to fail, it took the whole planner down with it, and whatever else was on
   * the screen and still being saved.
   */
  const change = (send: () => Promise<EditOutcome>): Promise<EditOutcome> =>
    save(() => send().catch(() => ({ error: CHANGE_LOST })));
  /**
   * And for the trip's name on a desk, whose field says a refusal under itself
   * too. The name goes on its own, as a phone's Edit trip sends it: sent with
   * the dates the page has, it would put back dates changed somewhere else
   * since, and would make dates still waiting to be saved, which the server
   * can yet turn away. A name that cannot be saved is said under the field
   * without being sent.
   */
  const saveName = async (
    _previous: TripSettingsOutcome,
    formData: FormData,
  ): Promise<TripSettingsOutcome> => {
    const named = tripTitleSchema.safeParse(formData.get("title"));
    if (!named.success) {
      return {
        saved: false,
        error: named.error.issues[0]?.message ?? "Check the name and save it again.",
        field: "title",
      };
    }
    const { error } = await save(() =>
      renameTripAction({
        slug: formData.get("slug"),
        editKey: formData.get("editKey"),
        title: named.data,
      }).catch(() => ({ error: CHANGE_LOST })),
    );
    return { saved: error === null, error, field: null };
  };
  /**
   * A change on the screen as it is asked for, with every time it moves that
   * can be known, and back if the server will not have it. Everything else that
   * is done to a day goes through here. `hold` keeps it back while a control is
   * still being pressed.
   */
  const show = (
    what: ShownChange,
    send: () => Promise<EditOutcome>,
    hold?: number,
  ): Promise<EditOutcome> => {
    setRefused(null);
    return saves.show(what, () => send().catch(() => ({ error: CHANGE_LOST })), hold);
  };
  /**
   * What sends a change shown before it is saved. Said as what it comes to, a
   * stop off its day, a stay of two hours, so the same change sent twice, its
   * answer lost on the way back, or kept in the tab while the page was
   * reloaded, comes to the same thing on the server.
   */
  const sendOf = (key: string, what: ShownChange): Promise<EditOutcome> => {
    switch (what.kind) {
      case "added":
        return addStopAction({
          slug,
          editKey: key,
          dayId: what.dayId,
          stopId: what.stop.id,
          providerPlaceId: what.stop.place.providerPlaceId ?? what.stop.place.id,
          session: null,
        });
      case "removed":
        return removeStopAction({ slug, editKey: key, stopId: what.stopId });
      case "end-removed":
        return setDayEndpointAction({
          slug,
          editKey: key,
          dayId: what.dayId,
          which: what.which,
          providerPlaceId: null,
          session: null,
        });
      case "stay":
        return setStopStayAction({
          slug,
          editKey: key,
          stopId: what.stopId,
          stayMinutes: what.stayMinutes,
        });
      case "way":
        return setLegModeAction({
          slug,
          editKey: key,
          dayId: what.dayId,
          stopId: what.stopId,
          mode: what.mode,
        });
      case "leaves":
        return setDayStartAction({
          slug,
          editKey: key,
          dayId: what.dayId,
          startAtMinutes: what.startAtMinutes,
        });
      case "note":
        return setStopNoteAction({ slug, editKey: key, stopId: what.stopId, note: what.note });
      case "end-set":
        return setDayEndpointAction({
          slug,
          editKey: key,
          dayId: what.dayId,
          which: what.which,
          providerPlaceId: what.place.providerPlaceId ?? what.place.id,
          session: null,
        });
      case "day-added":
        return addDayAction({ slug, editKey: key, dayId: what.dayId });
      case "named":
        return renameTripAction({ slug, editKey: key, title: what.title });
      case "city-set":
        return setDayCityAction({
          slug,
          editKey: key,
          dayId: what.dayId,
          providerPlaceId: what.city.providerPlaceId,
        });
      case "dates":
        return setTripDatesAction({
          slug,
          editKey: key,
          dates: { startDate: what.startDate, endDate: what.endDate },
          addedDayIds: what.addedDayIds,
          stopsTakenOff: what.stopsTakenOff,
        });
      case "day-reset":
        return clearDayAction({ slug, editKey: key, dayId: what.dayId });
      case "day-deleted":
        return deleteDayAction({ slug, editKey: key, dayId: what.dayId });
    }
  };
  /** And what sends stops moved, as the orders their days end up in. */
  const sendOrders =
    (key: string) =>
    (orders: readonly DayOrder[]): Promise<EditOutcome> =>
      arrangeStopsAction({ slug, editKey: key, orders }).catch(() => ({ error: MOVE_LOST }));
  /**
   * What is done with the answer to a change: it is said where the change was
   * asked for, and where that cannot be seen by now in the corner, under what
   * did not happen.
   */
  const tell =
    (answer: Answer, title: string) =>
    ({ error }: EditOutcome): void => {
      if (!answer(error) && error !== null) {
        setRefused({ title, words: error });
      }
    };
  /**
   * What did not happen, named as it is where the change is asked for, for a
   * change kept in the tab from before it was reloaded that is turned away as
   * it is sent again: a stop taken off the trip somewhere else meanwhile, say.
   */
  const notDone = (what: UnsavedChange): string => {
    const dayNamed = (dayId: string): string => {
      const at = days.findIndex((day) => day.plan.id === dayId);
      return at === -1 ? "its day" : `Day ${String(at + 1)}`;
    };
    const placeNamed = (stopId: string): string => stopNamed(days, stopId)?.name ?? "the place";
    switch (what.kind) {
      case "added":
        return `${what.stop.place.name} is not on ${dayNamed(what.dayId)}`;
      case "arranged":
        return "The stops were not moved";
      case "removed": {
        const stop = stopNamed(days, what.stopId);
        return stop === undefined
          ? "A place was not taken off the trip"
          : `${stop.name} is still on ${stop.dayName}`;
      }
      case "end-removed":
        return `Where ${dayNamed(what.dayId)} ${what.which}s was not changed`;
      case "stay":
        return `The time at ${placeNamed(what.stopId)} was not changed`;
      case "way":
        return `The way to ${what.stopId === null ? "the end of the day" : placeNamed(what.stopId)} was not changed`;
      case "leaves":
        return `When ${dayNamed(what.dayId)} leaves was not changed`;
      case "note":
        return `The note on ${placeNamed(what.stopId)} was not changed`;
      case "end-set":
        return `Where ${dayNamed(what.dayId)} ${what.which}s was not changed`;
      case "day-added": {
        const at = days.findIndex((day) => day.plan.id === what.dayId);
        return at === -1 ? "A day was not added" : `Day ${String(at + 1)} was not added`;
      }
      case "named":
        return "The trip's name was not changed";
      case "city-set":
        return `${dayNamed(what.dayId)} was not moved to ${what.city.name}`;
      case "dates":
        return "The trip's dates were not changed";
      case "day-reset":
        return `${dayNamed(what.dayId)} was not reset`;
      case "day-deleted":
        return `${dayNamed(what.dayId)} was not deleted`;
    }
  };
  /**
   * The changes shown that nobody has answered yet, kept in the tab's own
   * storage for as long as they are: a phone can put the page away while the
   * connection is down, and a page reloaded before they went would otherwise
   * open without them. Only on the edit link, which is what sends them, and
   * never the key itself, which stays in the link. Not the page's first empty
   * list, which would let go of what the tab kept before it is sent again.
   */
  const lastKept = useRef(unanswered);
  useEffect(() => {
    const store = tabStore();
    if (editKey === null || store === null || lastKept.current === unanswered) {
      return;
    }
    lastKept.current = unanswered;
    keepChanges(slug, unanswered, store);
  }, [editKey, slug, unanswered]);
  /**
   * What the tab kept from before it was reloaded, on the screen again as the
   * page opens and sent again in the order it was made. Each comes to the same
   * thing if it did reach the server the first time; one the server turns
   * away now is said in the corner, since nothing was asked from here.
   */
  const sendKeptAgain = useEffectEvent((key: string, kept: readonly UnsavedChange[]): void => {
    for (const what of kept) {
      const told = tell(NOWHERE_TO_SAY_IT, notDone(what));
      if (what.kind === "arranged") {
        void saves.arrange(what.orders, sendOrders(key)).then(told);
      } else {
        void show(what, () => sendOf(key, what)).then(told);
      }
    }
  });
  const reopened = useRef(false);
  useEffect(() => {
    const store = tabStore();
    if (editKey === null || store === null || reopened.current) {
      return;
    }
    reopened.current = true;
    sendKeptAgain(editKey, keptChanges(slug, store));
  }, [editKey, slug]);
  /**
   * A stop taken to another place in its day or to another day. A day that can
   * be seen to be full is not asked about at all.
   */
  const moveStop = (move: StopMove, answer: Answer): void => {
    const plans = days.map((day) => day.plan);
    const onto = plans.find((day) => day.id === move.dayId);
    const joins = onto?.stops.every((stop) => stop.id !== move.stopId) === true;
    const told = tell(answer, `${stopNamed(days, move.stopId)?.name ?? "The stop"} was not moved`);
    if (joins && onto.stops.length >= MAX_STOPS_PER_DAY) {
      told({ error: DAY_FULL_FOR_STOP });
      return;
    }
    const orders = ordersAfterMove(plans, move);
    if (editKey === null || withStopOrders(plans, orders) === plans) {
      return;
    }
    setRefused(null);
    void saves.arrange(orders, sendOrders(editKey)).then(told);
  };
  /**
   * A stop taken off its day, from its card or from its sheet. Both go with it,
   * so a refusal, which brings it back, is said in the corner.
   */
  const removeStop = (stopId: string): void => {
    const stop = stopNamed(days, stopId);
    if (editKey === null || stop === undefined) {
      return;
    }
    if (opened?.kind === "stop" && opened.stopId === stopId) {
      dismissWithIt();
    }
    setAnnounced(`Removed ${stop.name} from ${stop.dayName}`);
    const what: ShownChange = { kind: "removed", stopId };
    void show(what, () => sendOf(editKey, what)).then(
      tell(NOWHERE_TO_SAY_IT, `${stop.name} is still on ${stop.dayName}`),
    );
  };
  /** An end taken off a day, from its row on a desk or from its sheet. */
  const removeEnd = (dayId: DayId, which: "start" | "end", answer: Answer): void => {
    const at = days.findIndex((day) => day.plan.id === dayId);
    const end = days[at]?.plan[which] ?? null;
    if (editKey === null || end === null) {
      return;
    }
    if (opened?.kind === "endpoint" && opened.dayId === dayId && opened.which === which) {
      dismissWithIt();
    }
    const name = `Day ${String(at + 1)}`;
    const there = `${which}s at ${end.place.name}`;
    setAnnounced(`${name} no longer ${there}`);
    const what: ShownChange = { kind: "end-removed", dayId, which };
    void show(what, () => sendOf(editKey, what)).then(tell(answer, `${name} still ${there}`));
  };
  const setStay = (
    { stopId, stayMinutes }: { readonly stopId: string; readonly stayMinutes: number },
    answer: Answer,
    hold?: number,
  ): void => {
    const stop = stopNamed(days, stopId);
    if (editKey === null || stop === undefined) {
      return;
    }
    const what: ShownChange = { kind: "stay", stopId, stayMinutes };
    void show(what, () => sendOf(editKey, what), hold).then(
      tell(answer, `The time at ${stop.name} was not changed`),
    );
  };
  // Clearing the trip, or pulling its last day earlier, can leave fewer days
  // than the one being read. Without this the tab strip shows none of them as
  // chosen and the keyboard cannot reach any of them.
  const found = chosen.id === null ? -1 : days.findIndex((day) => day.plan.id === chosen.id);
  const selectedIndex = found === -1 ? Math.min(chosen.index, days.length - 1) : found;
  const selected = days[selectedIndex] ?? days[0];
  const dayName = `Day ${String(selectedIndex + 1)}`;
  /**
   * A place put on the end of the open day: on the screen as it is asked for,
   * with the name and the address it was chosen by, and off it again if the
   * server will not have it. Known by a name given to it here, so it is the
   * same stop before and after it is saved, and can be moved, noted or taken
   * off without waiting for that.
   */
  const addPlace = (place: ChosenPlace, session: string | null): Promise<EditOutcome> => {
    if (editKey === null || selected === undefined) {
      return Promise.resolve({ error: null });
    }
    if (selected.plan.stops.length >= MAX_STOPS_PER_DAY) {
      return Promise.resolve({ error: DAY_FULL_FOR_PLACE });
    }
    const stopId = crypto.randomUUID();
    const { providerPlaceId, name } = place;
    setAnnounced(`Added ${name} to ${dayName}`);
    return show(addedStop(stopId, selected.plan, place), () =>
      addStopAction({
        slug,
        editKey,
        dayId: selected.plan.id,
        stopId,
        providerPlaceId,
        session,
      }).catch(() => ({
        error: `Could not add ${name}. Check your connection and try it again.`,
      })),
    );
  };
  /** Says in the corner that a place did not go on the open day after all. */
  const sayNotAdded = (name: string, words: string): void => {
    setRefused({ title: `${name} is not on ${dayName}`, words });
  };
  /**
   * Whether the open day is changing places with another while that is
   * written. Its times are still the ones worked out for its old date, and
   * it says so until the new ones arrive. Not a day added and still being
   * saved, which has no other date it was worked out for, nor one moved up a
   * place by a day deleted before it, which is timed for its new date at once
   * as far as that can be known, as new dates are.
   */
  const rearranging =
    selected !== undefined &&
    drawnDays.findIndex((day) => day.plan.id === selected.plan.id) !==
      storedDays.findIndex((day) => day.plan.id === selected.plan.id);
  /**
   * Two days change places, from the strip, by their places in it. The trip
   * is shown in its new order at once and the open day stays open wherever
   * it went, held by its id from here on. The order goes back if the swap is
   * refused, and the open day with it.
   */
  const swapDays = (from: number, to: number): Promise<EditOutcome> => {
    const one = days[from];
    const other = days[to];
    if (editKey === null || one === undefined || other === undefined || from === to) {
      return Promise.resolve({ error: null });
    }
    if (selected !== undefined) {
      setChosen({ id: selected.plan.id, index: selectedIndex });
    }
    const swapped = swappedOrder(days, from, to);
    return new Promise((resolve) => {
      startArranging(async () => {
        arrange(swapped);
        resolve(
          await change(() =>
            swapDaysAction({
              slug,
              editKey,
              dayId: one.plan.id,
              withDayId: other.plan.id,
              from: { day: from, withDay: to },
            }),
          ),
        );
      });
    });
  };
  /**
   * One more day on the end of the trip, in the strip and opened as it is
   * pressed, since a day added is somewhere to put something. Named here, so
   * the same press sent twice, its answer lost on the way back, adds one day
   * and not two. A trip as long as a trip may be is told so at once, and
   * nothing is sent.
   */
  const addDay = (key: string, answer: Answer): void => {
    const told = tell(answer, `Day ${String(days.length + 1)} was not added`);
    if (days.length >= MAX_TRIP_DAYS) {
      told({ error: TRIP_FULL });
      return;
    }
    const dayId = crypto.randomUUID();
    setChosen({ id: dayId, index: days.length });
    setPicked(null);
    setSeeking("stop");
    const what: ShownChange = { kind: "day-added", dayId };
    void show(what, () => sendOf(key, what)).then(told);
  };
  /**
   * The trip's name on its own, from a phone's Edit trip: on the trip as it is
   * saved, and said in the corner if it is refused, the sheet having gone.
   */
  const rename = (key: string, name: string): void => {
    const what: ShownChange = { kind: "named", title: name };
    void show(what, () => sendOf(key, what)).then(
      tell(NOWHERE_TO_SAY_IT, "The trip's name was not changed"),
    );
  };
  /**
   * A day moved to another city, with the empty days after it in the same
   * one, as the city is chosen: by its name at once, and on the map once it
   * has been looked up. The panel it was chosen in is put away as it is, so
   * a refusal is said in the corner.
   */
  const moveToCity = (
    key: string,
    day: DayPlan,
    city: { readonly providerPlaceId: string; readonly name: string },
  ): void => {
    const at = days.findIndex((one) => one.plan.id === day.id);
    const what = movedToCity(days, day, city);
    void show(what, () => sendOf(key, what)).then(
      tell(NOWHERE_TO_SAY_IT, `Day ${String(at + 1)} was not moved to ${city.name}`),
    );
  };
  /**
   * The trip's first and last day, on the trip as they are saved, from a desk's
   * calendar or a phone's Edit trip, both of which are put away as they are.
   * Days they take off go with everything on them, as the calendar said before
   * they were saved: the sheet goes with a place on one of them, and the open
   * day, if it was one, gives way to the trip's new last day.
   */
  const changeDates = (key: string, startDate: string, endDate: string): void => {
    const count = daysBetween(startDate, endDate) + 1;
    const what = newDates(days, startDate, endDate, () => crypto.randomUUID());
    const takenOff = new Set(days.slice(count).map((day) => day.plan.id));
    if (
      (opened?.kind === "stop" && what.stopsTakenOff.includes(opened.stopId)) ||
      (opened?.kind === "endpoint" && takenOff.has(opened.dayId))
    ) {
      dismissWithIt();
    }
    if (selected !== undefined && takenOff.has(selected.plan.id)) {
      chooseDay(count - 1);
    }
    void show(what, () => sendOf(key, what)).then(
      tell(NOWHERE_TO_SAY_IT, "The trip's dates were not changed"),
    );
  };
  /**
   * Whether the sheet is open on a place on a day, one of its stops or one of
   * its ends, which goes with the day when it is started over or taken off.
   */
  const sheetOnDay = (dayId: DayId): boolean =>
    (opened?.kind === "endpoint" && opened.dayId === dayId) ||
    (opened?.kind === "stop" &&
      days.some(
        (day) => day.plan.id === dayId && day.plan.stops.some((stop) => stop.id === opened.stopId),
      ));
  /**
   * A day started over from its foot, as the question is answered: empty and
   * leaving at 09:00 at once. The question has gone by then, so a refusal,
   * which brings the day back as it was, is said in the corner.
   */
  const startOver = (key: string, dayId: DayId): void => {
    const at = days.findIndex((day) => day.plan.id === dayId);
    if (sheetOnDay(dayId)) {
      dismissWithIt();
    }
    setPicked(null);
    const what: ShownChange = { kind: "day-reset", dayId };
    void show(what, () => sendOf(key, what)).then(
      tell(NOWHERE_TO_SAY_IT, `Day ${String(at + 1)} was not reset`),
    );
  };
  /**
   * A day taken off the trip from its foot, as the question is answered: gone
   * at once, every day after it a day earlier. The open day goes by its place
   * from here, so the day that takes its place opens, or the one before it
   * when the last day went, and the day itself again if it comes back. A
   * refusal is said in the corner.
   */
  const takeDayOff = (key: string, dayId: DayId): void => {
    const at = days.findIndex((day) => day.plan.id === dayId);
    if (sheetOnDay(dayId)) {
      dismissWithIt();
    }
    setChosen({ id: null, index: at });
    setPicked(null);
    const what: ShownChange = { kind: "day-deleted", dayId };
    void show(what, () => sendOf(key, what)).then(
      tell(NOWHERE_TO_SAY_IT, `Day ${String(at + 1)} was not deleted`),
    );
  };
  const router = useRouter();
  /** Whether this planner is still on the page, for a deletion answered after it may have gone. */
  const onThePage = useRef(true);
  useEffect(() => {
    onThePage.current = true;
    return () => {
      onThePage.current = false;
    };
  }, []);
  /**
   * The trip deleted from its menu, as the question is answered: the page goes
   * to the front page at once, and the trip is deleted on the way. Until that
   * is answered, closing the page asks first, as it does for a change not yet
   * sent. Deleted, nothing of it is left in the tab.
   *
   * Turned away for a reason that is not about whose it is, the trip comes
   * back: the planner is opened on it again, or kept if it has not yet gone,
   * and the corner says why. Not once the page has gone on from the front page
   * to somewhere else, which is not taken away from. Turned away as not there,
   * it was deleted already, somewhere else, and there is nothing to come back
   * to.
   */
  const deleteTrip = (key: string): void => {
    const ask = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", ask);
    void deleteTripAction({ slug, editKey: key })
      .catch((): DeleteTripAnswer => ({ status: "failed", error: DELETE_LOST }))
      .then((answer) => {
        window.removeEventListener("beforeunload", ask);
        if (answer.status === "deleted") {
          const store = tabStore();
          if (store !== null) {
            keepChanges(slug, [], store);
          }
          return;
        }
        if (answer.status === "refused") {
          return;
        }
        const note: RefusedChange = { title: "The trip was not deleted", words: answer.error };
        if (onThePage.current) {
          setRefused(note);
        } else if (window.location.pathname === "/") {
          carryRefusal(slug, note);
        } else {
          return;
        }
        router.push(`/t/${slug}/edit/${key}`);
      });
    router.push("/");
  };
  /**
   * A place made one end of a day, from a desk's row, a phone's search or a
   * place's sheet: on the day as it is chosen, by the name and the address it
   * was chosen by, and on the map once it has been looked up. A place the end
   * is at already changes nothing. `session` is the search it was found in,
   * which the lookup ends.
   */
  const chooseEnd = (
    day: DayPlan,
    which: DayEnd,
    place: ChosenPlace,
    session: string | null,
    answer: Answer,
  ): void => {
    if (editKey === null) {
      return;
    }
    const what = setEnd(days, day, which, place);
    if (endsAt(day[which], what.place)) {
      return;
    }
    const at = days.findIndex((one) => one.plan.id === day.id);
    void show(what, () =>
      setDayEndpointAction({
        slug,
        editKey,
        dayId: day.id,
        which,
        providerPlaceId: place.providerPlaceId,
        session,
      }),
    ).then(tell(answer, `Where Day ${String(at + 1)} ${which}s was not changed`));
  };
  const first = days[0];
  const last = days[days.length - 1];
  /** How many stops each day has, for the dates to say what a shorter trip takes with it. */
  const stopsByDay = days.map((day) => day.plan.stops.length);

  const nothingToExport = drawnDays.every((day) => day.plan.stops.length === 0);
  /**
   * The export as a desk asks for it, from the trip's menu or the name's row:
   * the dialog over the window. A phone draws neither, and exports from the
   * Export view in the bar of views instead.
   */
  const openExport = (): void => {
    setExportOpen(true);
  };

  /** What the sheet is drawn from: the days as they are, or as they were for one going with what it was open on. */
  const sheetDays = leftFrom ?? days;
  const openedPlace = opened === null ? null : placeOpened(sheetDays, opened);
  /**
   * Which day the stop the sheet is open on is on, counted from zero, or -1.
   * Not necessarily the open day: the sheet stays on a stop across the tabs,
   * and taking the stop off has to name the day it is actually on.
   */
  const openedStopDay =
    opened?.kind === "stop"
      ? sheetDays.findIndex((day) => day.plan.stops.some((stop) => stop.id === opened.stopId))
      : -1;
  const openedStopPlanned = openedStopDay === -1 ? undefined : sheetDays[openedStopDay];
  /** The day in the strip a moving pill in the sheet is aimed at, by its place, or -1. */
  const aimedDay = aimedDayId === null ? -1 : days.findIndex((day) => day.plan.id === aimedDayId);
  /**
   * The card on the open day whose place a moving pill in the sheet would
   * give the stop, or null. Only while the stop is on the day being shown:
   * the sheet stays on a stop across the tabs, and another day's cards are
   * not drawn.
   */
  const aimedCard = openedStopDay === selectedIndex ? aimedPosition : null;
  const openStop = (stopId: string): void => {
    open({ kind: "stop", stopId });
  };
  /**
   * A stop's marker pressed. On a desk that opens the place beside the map; on
   * a phone it picks the stop out, as its card along the map's foot does, and
   * the card opens it.
   */
  const pressStop = (stopId: string): void => {
    if (narrowWindow()) {
      setPicked({ kind: "stop", stopId });
      return;
    }
    openStop(stopId);
  };
  /** One end of the open day opened, when the day has that end. */
  const openEnd = (which: "start" | "end"): void => {
    const at = selected?.plan[which] ?? null;
    if (selected !== undefined && at !== null) {
      open({ kind: "endpoint", dayId: selected.plan.id, which, placeId: at.place.id });
    }
  };
  /**
   * An end's marker pressed, the same way as a stop's: on a desk it opens the
   * place beside the map; on a phone it picks the end out, as its card along
   * the map's foot does, and the card opens it. A day that starts and ends in
   * one place has one marker, which answers as the start.
   */
  const pressEnd = (which: "start" | "end"): void => {
    if (narrowWindow()) {
      setPicked({ kind: "end", which });
      return;
    }
    openEnd(which);
  };
  /**
   * The end the pointer is on, and the end the sheet is open on, by the id
   * their place goes by now: either can have been taken from a place set as
   * an end before the page that saves it came, which goes by another id
   * once it has (see `sameEnd`), and the row and the marker go by that.
   */
  const hoveredEnd =
    hoveredEndpointId === null ? null : endIdNow(selected?.plan, hoveredEndpointId);
  const openedEnd =
    opened?.kind === "endpoint" && openedPlace !== null
      ? { dayId: opened.dayId, which: opened.which, placeId: openedPlace.id }
      : null;
  /** The place of the end picked out on a phone, which is how the map knows an end. */
  const pickedEndPlaceId =
    picked?.kind === "end" ? (selected?.plan[picked.which]?.place.id ?? null) : null;
  /** The place being looked at from a search, for the map to pin, or null. */
  const candidate = opened?.kind === "candidate" ? opened.place : null;
  /**
   * The end of the open day that place was found for, with the words its
   * sheet's button says, or null for one found as the next stop.
   */
  const candidateEnd =
    opened?.kind === "candidate" && opened.for !== "stop"
      ? {
          which: opened.for,
          words: endSearchWords(opened.for, dayName),
        }
      : null;
  /**
   * How much of the map's edge the sheet is over, for the map to frame the
   * day beside it. Counted while the sheet is put aside as well: the map is
   * framed for a sheet opening or closing, and putting one aside is done to
   * see what is under it, not to have the map move again. The sheet is on
   * the page exactly when there is a place for it, which is the same test
   * the page makes below. Not for one going with what it was open on: the map
   * is framed again for the place that went, and framed beside a sheet that is
   * all but gone it would move twice.
   */
  const covered = openedPlace === null || leftFrom !== null ? 0 : SHEET_REACH;

  /**
   * The open day as the map has it. The day it draws is let alone while nothing
   * on the map has changed, whatever has on the day: a longer stay, or the page
   * that comes once it is saved. The day it is framed on is that day, but while
   * only the order of its stops is being saved, the one before, since the
   * places are the same and the roads between them are not known again yet.
   * Kept as it is drawn rather than in an effect, so the map is never framed on
   * the one it is leaving.
   */
  const [onMap, setOnMap] = useState({ seen: selected, drawn: selected, framed: selected });
  if (selected !== onMap.seen) {
    const { drawn, framed } = onMap;
    const kept = selected !== undefined && drawn !== undefined && sameOnTheMap(selected, drawn);
    const now = kept ? drawn : selected;
    const roadsToCome =
      now !== undefined &&
      now.waiting !== undefined &&
      now.waiting.legs.size > 0 &&
      now.plan.id === framed?.plan.id &&
      samePlaces(now, framed);
    setOnMap({ seen: selected, drawn: now, framed: roadsToCome ? framed : now });
  }
  /**
   * The shape of each leg the day travels, in the same order the map builds
   * them. Held still between renders, or the map would redraw every marker each
   * time anything on the page changed.
   */
  const legPaths = useMemo(
    () => (onMap.drawn === undefined ? [] : roadsOf(onMap.drawn)),
    [onMap.drawn],
  );
  const framed = useMemo(
    () => ({
      start: onMap.framed === undefined ? null : placedEnd(onMap.framed, "start"),
      end: onMap.framed === undefined ? null : placedEnd(onMap.framed, "end"),
      stops: onMap.framed === undefined ? [] : placedStops(onMap.framed),
      legPaths: onMap.framed === undefined ? [] : roadsOf(onMap.framed),
    }),
    [onMap.framed],
  );

  /**
   * What the sheets kept for the browser's own print command are asked to
   * show: the open day, as the export prints it but with the notes on its
   * stops, since there is no window here to add them, without its map, and on
   * its own, without a cover or a ruled sheet. Held still between renders like
   * the paths above. The sheets measure the day again
   * whenever they are handed a new request, which is a layout of the whole
   * day read back by the browser, and this page renders again every time the
   * pointer crosses a card, a leg or a marker.
   */
  const printedDay = drawnDays[selectedIndex];
  const printRequest = useMemo(
    (): ExportRequest => ({
      ...DEFAULT_EXPORT,
      dayIds: printedDay === undefined ? [] : [printedDay.plan.id],
      map: false,
      notes: true,
      cover: false,
      ruled: false,
    }),
    [printedDay],
  );

  /**
   * A phone's map view carries the days and the day's stops along its foot,
   * under the search at its top. Never on a desk, where both are in the
   * planner beside the map.
   */
  const mapDay = (
    <MapDay
      days={days}
      selectedIndex={selectedIndex}
      onSelect={chooseDay}
      picked={picked}
      onPick={setPicked}
      onOpen={openStop}
      onOpenEnd={openEnd}
    />
  );

  return (
    /*
     * One row, stated. A grid's implicit row is auto sized, so it grows to fit
     * whatever the tallest pane holds and takes the page with it, however tall
     * the grid itself was told to be. minmax(0,1fr) pins the row to the
     * viewport and lets both panes shrink inside it, and the hidden overflow is
     * the guarantee: nothing in either pane can scroll the window instead of
     * itself.
     *
     * The list's column is --pane where the handle on its edge has set one,
     * and the width it was laid out with otherwise.
     *
     * On a phone this is the box the Plan view scrolls in, the window's
     * height, as the Export view scrolls in its page and the map stands still:
     * the window itself never scrolls (see globals.css), so the browser holds
     * its bars still on every view. A box that scrolls rather than one fixed
     * to the window, which would hold the sheets drawn from the day, the
     * trip's menu and a leg's ways, under the bar of views. Kept from
     * scrolling the page behind it at either end, as the export's is.
     *
     * Whatever it brings into view, a field the keyboard moves to or a row it
     * opens, is brought to clear of the bar of views floating over its foot.
     * Scroll anchoring off, as it is on the day's own list on a desk and for
     * the same reason: the browser holds whatever it picked still when
     * something above it changes, so a stop moved down the day was moved out
     * of sight to keep the row it passed where it was.
     */
    <main
      ref={shell}
      className="planner-shell relative h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_var(--pane,clamp(460px,38%,600px))] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden max-lg:scroll-pt-4 max-lg:scroll-pb-[104px] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:[overflow-anchor:none]"
    >
      {/* The search. On a desk it sits in the corner of the map, where a map
          search belongs, 24px in and 28px down, and over the sheet as well as
          the map, the way a map search floats over the panel it opened: the
          field stays put whatever is under it, and the sheet keeps its own
          top clear for it. That is where a map search sits in the panel it
          opened: 16px in from the sheet's sides and 20px down from its top,
          with the sheet standing 8px in. As wide as the sheet less the 16px
          at each side, 376px, so over the sheet it sits centred in it, and
          over the map alone it is the same field in the same place.

          On a phone it is on the map view, as design 1b of "PlanToGo iPhone
          app" has it: over the map's top, 12px down and 14px in at either
          side, with its lift, since it floats over the map as it does on a
          desk, and its quick searches standing on the map under it. Its list
          opens over everything on the map, the day's rows at its foot
          included, which stay where they are under it. Under every sheet,
          above the map, and out of the page on any other view.

          The day's rows are laid here with it, after it, so they stand under
          its list as it opens over the map: a finger still scrolls them
          sideways with the search open, and a press on them closes it as a
          press on the map does.

          First in the page, before the map it floats over, so the keys come
          to it as the eye does, before the map's own controls: after the map,
          it was nine stops of Tab behind Google's. On a desk that puts it a
          layer up, 50, over the map opened to the whole window, which stands
          on 40 and comes after it now; every panel over the whole page, the
          questions, the export, a picture, comes after it still and stays
          over it. On a phone the order changes nothing: it and the map stand
          on layers of their own, 30 and 20. On its side a phone has it on 40,
          over the bar of views, which its list comes down across there
          (place-search.css), and still under every sheet. */}
      {editKey !== null && selected !== undefined ? (
        <div
          className={`print:hidden lg:absolute lg:top-[28px] lg:left-[24px] lg:z-50 lg:w-[376px] ${
            view === "map"
              ? "max-lg:fixed max-lg:inset-x-0 max-lg:top-0 max-lg:z-30 max-lg:px-[14px] max-lg:pt-[max(12px,env(safe-area-inset-top))] max-lg:[@media(height<500px)]:z-40"
              : "max-lg:hidden"
          }`}
        >
          <PlaceSearch
            slug={slug}
            editKey={editKey}
            dayName={dayName}
            field={searchField}
            near={searchBias(
              drawnDays.map((day) => day.plan),
              selectedIndex,
            )}
            dayCity={selected.plan.city}
            cityPlaced={selected.waiting?.cityUnplaced !== true}
            cities={citiesOf(days.map((day) => day.plan))}
            onChangeCity={(city) => {
              moveToCity(editKey, selected.plan, city);
            }}
            onTheTrip={placesOnTheTrip(days.map((day) => day.plan))}
            showing={openedPlace?.name ?? null}
            onChoose={(place) => {
              open({ kind: "candidate", place, for: seeking });
            }}
            onClear={dismiss}
            onAdd={({ place, session }) => addPlace({ ...place, position: null }, session)}
            onRefused={sayNotAdded}
            onAnnounce={setAnnounced}
            end={
              seeking === "stop"
                ? null
                : {
                    ...endSearchWords(seeking, dayName),
                    // The search is put away as the end is set, so a refusal
                    // is said in the corner.
                    onSet: ({ place, session }) => {
                      chooseEnd(
                        selected.plan,
                        seeking,
                        { ...place, position: null },
                        session,
                        NOWHERE_TO_SAY_IT,
                      );
                      setSeeking("stop");
                    },
                  }
            }
            onPutAway={() => {
              setSeeking("stop");
            }}
            phone={view === "map"}
          />
          <div className="relative z-0 lg:hidden">{mapDay}</div>
        </div>
      ) : null}

      <section
        aria-label="Map of this day"
        className={
          // Opened on a desk, the map covers the planner beside it rather
          // than the window: the browser keeps its own chrome, and getting
          // back is the same button rather than a key nobody was told about.
          //
          // On a phone the map is a view of its own over the whole window,
          // under the bar of views. It is kept in the page at that size
          // while the day's list is shown, only not seen, so the day is
          // framed for the window it will be seen in whenever the map view
          // is chosen.
          //
          // On a desk the section has no z-index: a grid item with one is a
          // stacking context of its own, and the search field in the map's
          // corner has to be able to float over the sheet, which is laid
          // over the map from outside it.
          `bg-paper-sunken max-lg:fixed max-lg:inset-0 max-lg:z-20 ${
            view === "map" ? "" : "max-lg:invisible"
          } ${expanded ? "lg:fixed lg:inset-0 lg:z-40" : "lg:static lg:h-full lg:min-h-0"}`
        }
      >
        <div className="relative h-full w-full">
          {selected === undefined || onMap.drawn === undefined ? null : (
            <Contained fallback={<MapNotice>{MAP_NOT_LOADED}</MapNotice>}>
              <TripMap
                hoveredStopId={hoveredStopId ?? (picked?.kind === "stop" ? picked.stopId : null)}
                onHoverStop={setHoveredStopId}
                openedStopId={opened?.kind === "stop" ? opened.stopId : null}
                onOpenStop={pressStop}
                // The map says which end was pressed; which day, and what stands
                // there, is known here.
                onOpenEndpoint={pressEnd}
                hoveredLegIndex={hoveredLegIndex ?? (picked?.kind === "leg" ? picked.index : null)}
                onHoverLeg={setHoveredLegIndex}
                hoveredEndpointId={hoveredEnd ?? pickedEndPlaceId}
                onHoverEndpoint={setHoveredEndpointId}
                // What a phone has picked out, for the map to go to; an end
                // by its place, which is how the map knows one.
                picked={
                  picked === null || picked.kind !== "end"
                    ? picked
                    : pickedEndPlaceId === null
                      ? null
                      : { kind: "end", placeId: pickedEndPlaceId }
                }
                // By its place, which is how the map knows an end; and only on
                // the day being shown, since the same place can end another.
                openedEndpointId={
                  openedEnd !== null && openedEnd.dayId === selected.plan.id
                    ? openedEnd.placeId
                    : null
                }
                // A press on the map, anywhere but a marker, also lets go of
                // whatever a phone's rows have picked out, as a press beside
                // anything picked does. Moving nothing, it is not said to have
                // closed anything, so the next framing of the day goes ahead.
                onPressMap={() => {
                  setPicked(null);
                  return dismissFromMap();
                }}
                candidate={candidate}
                covered={covered}
                expanded={expanded}
                onToggleExpanded={() => {
                  setExpanded(!expanded);
                }}
                start={onMap.drawn.plan.start}
                end={onMap.drawn.plan.end}
                stops={onMap.drawn.plan.stops}
                endTravelMode={onMap.drawn.plan.endTravelMode}
                legPaths={legPaths}
                waitingLegs={onMap.drawn.waiting?.legs ?? NONE}
                unplaced={onMap.drawn.waiting?.unplaced ?? NONE}
                unplacedEnds={onMap.drawn.waiting?.unplacedEnds ?? NONE}
                framed={framed}
                centre={onMap.drawn.plan.city?.position ?? centre}
                searchOnTop={editKey !== null}
              />
            </Contained>
          )}
          {/* For a reader, who has no search over the map; for someone who may
              edit they are laid with the search, below. */}
          {editKey === null ? mapDay : null}
        </div>
      </section>

      {/* Sunken paper: the ground the trip's pill, the day's card and the
          stops are laid on, each a step or two up from it. On a phone it is
          the Plan view, on the page's own paper, scrolling in the planner's
          box, no wider than reads well on a tablet held upright, and not seen
          while another view is over it. */}
      <section
        className={`relative flex min-h-0 flex-col border-rule bg-paper-sunken lg:h-full lg:min-h-0 lg:border-l max-lg:mx-auto max-lg:w-full max-lg:max-w-[640px] max-lg:bg-transparent ${
          view !== "plan" ? "max-lg:invisible" : ""
        }`}
      >
        <PaneHandle shell={shell} />

        {/* A reader who cannot edit has no actions to put on the name's row,
            so what they get instead is the reason why. Over the pill, on
            the gutter, and close enough to it to read as its caption. */}
        {editKey === null ? (
          <p className="-mb-[6px] shrink-0 px-[18px] pt-3 text-meta text-ink-muted max-lg:-mb-2 max-lg:px-5 max-lg:pt-4">
            Shared with you, read only
          </p>
        ) : null}

        <SavedNote
          at={saved}
          offline={
            !offline ? null : editKey === null ? "reading" : pending ? "waiting" : "ready"
          }
          caughtUp={caughtUp}
        />

        <DayPlanner
          title={title}
          days={days}
          hoveredStopId={hoveredStopId}
          onHoverStop={setHoveredStopId}
          onOpenStop={openStop}
          onOpenEndpoint={(endpoint) => {
            open({ kind: "endpoint", ...endpoint });
          }}
          // What the sheet is on, for a desk's day to mark the card or the
          // row it was opened from. Held while the sheet is put aside, since
          // it is still open on the same place.
          openedStopId={opened?.kind === "stop" ? opened.stopId : null}
          openedEndpoint={openedEnd}
          movingTo={aimedCard}
          hoveredLegIndex={hoveredLegIndex}
          onHoverLeg={setHoveredLegIndex}
          hoveredEndpointId={hoveredEnd}
          onHoverEndpoint={setHoveredEndpointId}
          selectedIndex={selectedIndex}
          onSelect={chooseDay}
          rearranging={rearranging}
          exporting={
            <TripExport where="heading" disabled={nothingToExport} onOpen={openExport} />
          }
          onFindPlace={editKey === null ? null : findPlace}
          onFindEnd={editKey === null ? null : find}
          onCarrying={saves.carrying}
          noteStays={offline}
          onAddDay={
            editKey === null
              ? null
              : (answer) => {
                  addDay(editKey, answer);
                }
          }
          actions={
            editKey !== null && selected !== undefined
              ? {
                  changeLegMode: ({ stopId, mode }, answer) => {
                    const to =
                      stopId === null
                        ? selected.plan.end?.place.name
                        : stopNamed(days, stopId)?.name;
                    const what: ShownChange = { kind: "way", dayId: selected.plan.id, stopId, mode };
                    void show(what, () => sendOf(editKey, what)).then(
                      tell(answer, `The way to ${to ?? "the next place"} was not changed`),
                    );
                  },
                  setDayStart: ({ startAtMinutes }, answer) => {
                    const what: ShownChange = {
                      kind: "leaves",
                      dayId: selected.plan.id,
                      startAtMinutes,
                    };
                    void show(what, () => sendOf(editKey, what)).then(
                      tell(answer, `When ${dayName} leaves was not changed`),
                    );
                  },
                  setStay,
                  setDayEndpoint: ({ which, place }, answer) => {
                    chooseEnd(selected.plan, which, { ...place, position: null }, null, answer);
                  },
                  removeDayEndpoint: ({ which }, answer) => {
                    removeEnd(selected.plan.id, which, answer);
                  },
                  setNote: ({ stopId, note }) => {
                    const what: ShownChange = { kind: "note", stopId, note };
                    return show(what, () => sendOf(editKey, what));
                  },
                  removeStop: ({ stopId }) => {
                    removeStop(stopId);
                  },
                  moveStop: ({ stopId, toPosition }, answer) => {
                    moveStop({ stopId, dayId: selected.plan.id, toPosition }, answer);
                  },
                  moveStopToDay: moveStop,
                  clearDay: () => {
                    startOver(editKey, selected.plan.id);
                  },
                  deleteDay: () => {
                    takeDayOff(editKey, selected.plan.id);
                  },
                }
              : null
          }
          settings={
            editKey !== null && first !== undefined && last !== undefined ? (
              <TripSettings
                slug={slug}
                editKey={editKey}
                title={title}
                startDate={first.plan.date}
                endDate={last.plan.date}
                stopsByDay={stopsByDay}
                tabs={
                  <DayTabs
                    days={days.map((day) => day.plan)}
                    selectedIndex={selectedIndex}
                    onSelect={chooseDay}
                    onAddDay={(answer) => {
                      addDay(editKey, answer);
                    }}
                    adding={addingDay}
                    onSwapDays={swapDays}
                    movingTo={aimedDay === -1 ? null : aimedDay}
                  />
                }
                actions={
                  <TripMenu label="Trip actions">
                    {/* A phone's way to the name and the dates, which a desk
                        changes on the name's row instead. */}
                    <EditTrip
                      title={title}
                      startDate={first.plan.date}
                      endDate={last.plan.date}
                      stopsByDay={stopsByDay}
                      onRename={(name) => {
                        rename(editKey, name);
                      }}
                      onDates={(startDate, endDate) => {
                        changeDates(editKey, startDate, endDate);
                      }}
                    />
                    <ShareLinks slug={slug} editKey={editKey} />
                    <MenuExport disabled={nothingToExport} onOpen={openExport} />
                    <TripActions
                      onDelete={() => {
                        deleteTrip(editKey);
                      }}
                      startAnotherPath="/"
                    />
                  </TripMenu>
                }
                onSave={saveName}
                onDates={(startDate, endDate) => {
                  changeDates(editKey, startDate, endDate);
                }}
              />
            ) : null
          }
        />
      </section>

      {/* A view can be chosen while the search is open; the press closes the
          search on its way. */}
      <ViewTabs view={view} onView={chooseView} exportDisabled={nothingToExport} />

      {/* A phone's Export view, under the bar of views. It lays out the
          sheets it is choosing, unseen, and they are what the printer gets
          while it is up, as the dialog's preview is. */}
      {view === "export" && selected !== undefined ? (
        <Contained
          fallback={
            <ExportNotOpened
              onGone={() => {
                chooseView("plan");
                setRefused(EXPORT_NOT_LOADED);
              }}
            />
          }
        >
          <ExportPage
            title={savedTitle}
            slug={slug}
            cityName={cityName}
            days={drawnDays}
            layout="page"
            onClose={() => {
              chooseView("plan");
            }}
          />
        </Contained>
      ) : null}

      {exportOpen && selected !== undefined ? (
        <Contained
          fallback={
            <ExportNotOpened
              onGone={() => {
                setExportOpen(false);
                setRefused(EXPORT_NOT_LOADED);
              }}
            />
          }
        >
          <ExportDialog
            title={savedTitle}
            slug={slug}
            cityName={cityName}
            days={drawnDays}
            onClose={() => {
              setExportOpen(false);
            }}
          />
        </Contained>
      ) : view === "export" && selected !== undefined ? null : (
        <PrintedTrip
          key={selected?.plan.id}
          title={savedTitle}
          days={drawnDays}
          maps={NO_MAPS}
          request={printRequest}
          visible={false}
        />
      )}

      {/* Last in the page rather than inside the map pane, so that on a phone
          it stacks over the planner's own header and not under it. On a wide
          window it is placed over the map pane all the same, which is the
          left of this grid. */}
      {opened === null || openedPlace === null ? null : (
        <PlaceSheet
          key={keyOf(opened)}
          slug={slug}
          place={openedPlace}
          editKey={editKey}
          onTrip={
            opened.kind === "endpoint" ||
            (opened.kind === "stop" &&
              drawnDays.some((day) => day.plan.stops.some((stop) => stop.id === opened.stopId)))
          }
          /* What the sheet can do to the trip: put a place found in a search
             on the open day, as its next stop or as the end a phone's search
             was finding, or take a stop off the day it is on, or an end off
             its day, which a desk's row can take off as well. An editor only; a
             reader looks and nothing more. One expression rather than a function worked
             out here, because a function called while rendering that builds
             these closures over `save` is one the compiler cannot see is
             not reading a ref as it renders. */
          action={
            editKey === null
              ? null
              : opened.kind === "candidate" && selected !== undefined
                ? candidateEnd === null
                  ? {
                      kind: "add",
                      words: `Add to ${dayName}`,
                      run: () => {
                        // A place found in a search always has its provider's
                        // id; only a pin dropped by hand has none.
                        const { providerPlaceId, name, address, position } = opened.place;
                        if (providerPlaceId === null) {
                          return Promise.resolve({
                            error: "That place could not be read. Search again.",
                          });
                        }
                        if (selected.plan.stops.length >= MAX_STOPS_PER_DAY) {
                          return Promise.resolve({ error: DAY_FULL_FOR_PLACE });
                        }
                        // The sheet goes as the place goes on the day, so a
                        // refusal comes with nothing of it left to say why.
                        // The look that opened this sheet ended the search
                        // session and left the place in our own table, which
                        // is where the add reads it from.
                        void addPlace({ providerPlaceId, name, address, position }, null).then(
                          ({ error }) => {
                            if (error !== null) {
                              sayNotAdded(name, error);
                            }
                          },
                        );
                        return Promise.resolve({ error: null });
                      },
                    }
                  : {
                      kind: "add",
                      words: candidateEnd.words.title,
                      run: () => {
                        // Null would take the end off rather than set it. A
                        // place found in a search always has its provider's
                        // id; only a pin dropped by hand has none.
                        const { providerPlaceId, name, address, position } = opened.place;
                        if (providerPlaceId === null) {
                          return Promise.resolve({
                            error: "That place could not be read. Search again.",
                          });
                        }
                        // The sheet goes as the end is set, so a refusal is
                        // said in the corner. The look that opened it left
                        // the place in our own table, where the end is read
                        // from, and placed it on the map.
                        chooseEnd(
                          selected.plan,
                          candidateEnd.which,
                          { providerPlaceId, name, address, position },
                          null,
                          NOWHERE_TO_SAY_IT,
                        );
                        setSeeking("stop");
                        setAnnounced(candidateEnd.words.done(name));
                        return Promise.resolve({ error: null });
                      },
                    }
                : opened.kind === "stop" && openedStopDay !== -1
                  ? {
                      kind: "remove",
                      words: `Remove from Day ${String(openedStopDay + 1)}`,
                      run: () => {
                        removeStop(opened.stopId);
                        return Promise.resolve({ error: null });
                      },
                    }
                  : opened.kind === "endpoint"
                    ? {
                        kind: "remove",
                        words: ENDS[opened.which].removePoint,
                        // On a desk as well as a phone, though a desk's row
                        // can take it off too: the sheet of a stop offers to
                        // take the stop off, and the sheet of an end did not.
                        run: () => {
                          removeEnd(opened.dayId, opened.which, NOWHERE_TO_SAY_IT);
                          return Promise.resolve({ error: null });
                        },
                      }
                    : null
          }
          /* On a phone a stop is changed here rather than on the day: its
             times, its stay, its note and its place in the day, under its
             name; and an end of a day is changed for another here too. A
             desk is drawn only the stop's place in the day, its card having
             the rest. */
          details={
            opened.kind === "endpoint" && editKey !== null ? (
              <EndDetails
                which={opened.which}
                onChange={() => {
                  changeEnd(opened);
                }}
              />
            ) : opened.kind === "stop" && openedStopPlanned !== undefined ? (
              <StopDetails
                day={openedStopPlanned}
                dayIndex={openedStopDay}
                days={sheetDays.map((day) => day.plan)}
                stopId={opened.stopId}
                actions={
                  editKey === null
                    ? null
                    : {
                        setStay: (stay, answer) => {
                          setStay(stay, answer, STAY_WRITTEN_AFTER_MS);
                        },
                        setNote: ({ stopId, note }) => {
                          const what: ShownChange = { kind: "note", stopId, note };
                          return show(what, () => sendOf(editKey, what));
                        },
                        moveStop: ({ stopId, toPosition }, answer) => {
                          moveStop(
                            { stopId, dayId: openedStopPlanned.plan.id, toPosition },
                            answer,
                          );
                        },
                        moveStopToDay: moveStop,
                      }
                }
                leaving={leaving}
                // Marked in the planner beside the sheet, so on a desk only:
                // a phone's sheet is the whole window, with nothing beside it.
                onAim={(aim) => {
                  const shown = aim === null || narrowWindow() ? null : aim;
                  setAimedDayId(shown?.kind === "day" ? shown.dayId : null);
                  setAimedPosition(shown?.kind === "place" ? shown.toPosition : null);
                }}
              />
            ) : null
          }
          leaving={leaving}
          onLeave={dismiss}
          aside={aside}
          onPutAside={() => {
            setAside(true);
          }}
          onBringBack={() => {
            setAside(false);
          }}
          onClose={() => {
            setOpened(null);
            setLeaving(false);
            setLeftFrom(null);
          }}
        />
      )}

      <RefusedNote
        refused={refused}
        onClose={() => {
          setRefused(null);
        }}
      />

      {/* In a region that is always there, so each new sentence is read out. */}
      <p aria-live="polite" className="sr-only">
        {announced}
      </p>
    </main>
  );
}
