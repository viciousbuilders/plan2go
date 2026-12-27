"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { object, optional, safeParse, string } from "zod/mini";
import {
  AlertIcon,
  BookOpenIcon,
  ChartIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  DownloadIcon,
  LoaderIcon,
  MapIcon,
  NotebookIcon,
  NoteIcon,
  PinIcon,
  RouteIcon,
} from "@/ui/icons";
import { FINGER_ROOM } from "@/ui/finger-room";
import { keepTabInside } from "@/ui/keep-tab-inside";
import { Notice } from "@/ui/notice";
import { useScrollBar } from "@/ui/use-scroll-bar";
import { useSlidingPill } from "@/ui/use-sliding-pill";
import type { PlannedDay } from "../compute-trip";
import { dayMapSources } from "./day-map-source";
import { exportRequestQuery, MOST_DAYS } from "./export-query";
import type { ExportRequest } from "./export-request";
import { DEFAULT_EXPORT, exportRequestKey } from "./export-request";
import { formatTripDates } from "@/core/time/date-range";
import { formatDayChip, formatDayTab } from "../format-day-date";
import { exportFileName, LONGEST_FILE_NAME, tidyFileName } from "./export-name";
import type { Ink, MapSize, Orientation, PaperSize, TextSize } from "./paper";
import { sheetGeometry } from "./paper";
import { PrintedTrip } from "./printed-trip";
// Its stylesheet, export-dialog.css, is brought in by the button that opens
// it, trip-export, and is on the page before the dialog is fetched.

/** The heading over the preview. Sentence case, as every label here is. */
const HEADING = "text-label font-semibold text-ink-muted";

/** The heading over each group of choices in the column: Days, Include, Page setup. */
const GROUP = "text-small/none font-bold text-neutral-700";

/** The ring every control here takes under the keyboard, as everywhere in the product. */
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/**
 * A choice in the export pressed and turned on or off: a day for the file,
 * on a desk and on a phone, and a desk's toggle of what the file includes.
 * Pressed, it sinks to 95 percent, as a quick search does on the map, and
 * comes back as it is let go; turned, its ground, edge and words go from one
 * colour to the other over the 250ms on the curve a phone's switch is thrown
 * on, so the choice is seen to be made rather than the choice swapped for
 * another. A day that cannot be chosen does not sink, and under reduced
 * motion nothing does and the colours change at once.
 */
const TOGGLE_MOTION =
  "transition-[background-color,border-color,color,scale] duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:enabled:active:scale-95 motion-reduce:transition-none";

/** What the export route says when it will not, or cannot, draw the file. */
const refusalSchema = object({ error: string(), action: optional(string()) });

/** What is said when the route could not be reached at all. */
const UNREACHABLE = "Could not reach the server. Check your connection and export again.";

/**
 * What is said when the server answered without saying why, which is what a
 * platform says when the function ran out of time or fell over: the server
 * was reached, so the connection is not the thing to check.
 */
const UNFINISHED = "Could not finish the file on the server. Your trip is saved, export again in a moment.";

/** What asking the server for the file came to. */
type Outcome =
  | { readonly kind: "file"; readonly file: Blob }
  | { readonly kind: "refused"; readonly said: string }
  | { readonly kind: "called-off" };

/**
 * The file, asked for. The request is spelled out in the address, the same
 * way the server's browser is then told it. What comes back is the file, or a
 * sentence about why not: the server's own when it gave one, another when it
 * answered without one, and another when it was never reached. Called off, it
 * is none of those. Kept out of the dialog, which the compiler that keeps its
 * preview from being drawn again on every keystroke cannot take with a try
 * inside it.
 */
async function askForFile(request: ExportRequest, slug: string, signal: AbortSignal): Promise<Outcome> {
  const query = exportRequestQuery(request);
  query.set("slug", slug);
  try {
    const response = await fetch(`/api/export?${query.toString()}`, { signal });
    if (response.ok) {
      return { kind: "file", file: await response.blob() };
    }
    const refusal = safeParse(refusalSchema, await response.json().catch(() => null));
    if (signal.aborted) {
      return { kind: "called-off" };
    }
    return {
      kind: "refused",
      said: refusal.success
        ? [refusal.data.error, refusal.data.action].filter(Boolean).join(" ")
        : UNFINISHED,
    };
  } catch {
    return signal.aborted ? { kind: "called-off" } : { kind: "refused", said: UNREACHABLE };
  }
}

/**
 * How the bar moves while the server draws the file. The server says nothing
 * until the file is done, so the bar is paced by the clock rather than told:
 * each tick closes a share of what is left to its ceiling, quick at first and
 * slower as it goes, so it is always seen to move and is never full before
 * the file is. The file arriving fills the rest.
 */
const PROGRESS_TICK_MS = 140;
const PROGRESS_SHARE = 0.05;
const PROGRESS_CEILING = 90;

/** How long Saved is said before the button comes back. */
const SAVED_FOR_MS = 2600;

/**
 * The room between one page and the next in a phone's preview, said to the
 * stylesheet, which spaces the pages by it.
 */
const PAGE_GAP = 12;

/**
 * What a page keeps clear of the window's sides in a phone's preview, where
 * the pages stand one under the next as wide as the window lets them be. Side
 * by side, a row of pages had to keep each one short enough for the window's
 * width, so a page of A4 stood in the middle of a tall window with as much
 * empty ground over it as under it.
 */
const PAGE_SIDE = 12;

/**
 * The file, saved: a link to it made, followed and taken away again in one
 * breath, which is how a page saves a file it holds under a name of its own.
 * The address is let go a moment later, once the browser has begun the save.
 */
function saveFile(blob: Blob, fileName: string): void {
  const address = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = address;
  link.download = fileName;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(address);
  }, 60_000);
}

/**
 * The box scrolled on by the least that brings the foot of what is given up
 * to where the box keeps things in sight, its scroll padding, and never so far
 * that the top of it goes past the scroll padding at the box's top: given
 * more than the box holds, its top stands there and the rest goes on under
 * the foot. Only ever on, never back: what is given is what was just pressed,
 * and is in sight already. A desk's column keeps the room its padding does,
 * so what is last in it stands as scrolled to its end it would; a phone's
 * page keeps clear of the bar of views floating over its foot.
 *
 * The box alone, where the browser's own way of bringing something into sight
 * goes on to every box around it that could be scrolled, the dialog's frame
 * included, which cuts off its corners and would be moved inside them.
 */
function bringIntoColumn(column: HTMLElement, shown: HTMLElement): void {
  const room = column.getBoundingClientRect();
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(column);
  const box = shown.getBoundingClientRect();
  const by = Math.min(
    box.bottom - (room.bottom - parseFloat(scrollPaddingBottom)),
    box.top - (room.top + parseFloat(scrollPaddingTop)),
  );
  if (by > 0) {
    column.scrollTop += by;
  }
}

/** What a row of the page setup offers: a value, what its pill says, and what is read out. */
interface SetupOption<T extends string> {
  readonly value: T;
  readonly label: string;
  /** Read out in place of the pill's words where they are shorter than the word: "S" is "Small". */
  readonly spoken?: string;
}

const PAPERS: readonly SetupOption<PaperSize>[] = [
  { value: "a4", label: "A4" },
  { value: "a5", label: "A5" },
];

const ORIENTATIONS: readonly SetupOption<Orientation>[] = [
  { value: "portrait", label: "Portrait" },
  { value: "landscape", label: "Landscape" },
];

/** The map's size and the words', each said as its letter. */
const SIZES: readonly SetupOption<MapSize & TextSize>[] = [
  { value: "small", label: "S", spoken: "Small" },
  { value: "medium", label: "M", spoken: "Medium" },
  { value: "large", label: "L", spoken: "Large" },
];

const INKS: readonly SetupOption<Ink>[] = [
  { value: "colour", label: "Colour" },
  { value: "mono", label: "B&W", spoken: "Black and white" },
];

/** The two things there are to export: the whole trip, or its cover alone. */
const MODES: readonly { readonly coverOnly: boolean; readonly label: string }[] = [
  { coverOnly: false, label: "Full trip" },
  { coverOnly: true, label: "Cover only" },
];

/** The shape of each of the two, half the switch each, its word in the middle. */
const MODE = "flex flex-1 items-center justify-center rounded-pill py-[10px] text-[13.5px]/none font-bold";

/** What the pill in force says, for the line the page setup folds to. */
function labelOf<T extends string>(options: readonly SetupOption<T>[], value: T): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

/** The shape of a pill on a track, in the dialog's column or on a phone's page. */
function setupPill(roomy: boolean): string {
  return `flex flex-1 items-center justify-center rounded-pill font-bold ${
    roomy ? "py-[10px] text-small/none" : "py-[7px] text-meta/none"
  }`;
}

/**
 * One thing about the paper that is one of a few: a word, and beside it a
 * track of pills with the one in force raised on the sheet's white, one pill
 * for the track slid to the one chosen (see use-sliding-pill), its word in
 * ink wherever it has got to and the rest neutral 600. The one in force
 * paints its own until the pill is placed. A row of radio buttons to a
 * screen reader, which is what it is.
 */
function SetupRow<T extends string>({
  title,
  options,
  value,
  onChange,
  roomy = false,
}: {
  readonly title: string;
  readonly options: readonly SetupOption<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  /**
   * On a phone's page of its own rather than in the dialog's column: the track
   * sunk into the page, as the switch between the full trip and the cover is
   * there, and each pill a finger's height.
   */
  readonly roomy?: boolean;
}) {
  const track = useSlidingPill<HTMLDivElement>(
    options.findIndex((option) => option.value === value),
  );
  return (
    <div className="flex items-center gap-[10px]">
      <span aria-hidden="true" className="w-[52px] shrink-0 text-[12.5px]/none font-semibold text-neutral-600">
        {title}
      </span>
      <div
        ref={track}
        role="radiogroup"
        aria-label={title}
        className={`group/track relative flex flex-1 gap-[2px] rounded-pill ${roomy ? "bg-paper-sunken p-1" : "bg-neutral-200 p-[3px]"}`}
      >
        <span aria-hidden="true" className="sliding-pill rounded-pill bg-sheet shadow-sm" />
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={option.spoken}
              onClick={() => {
                onChange(option.value);
              }}
              className={`${setupPill(roomy)} relative ${FOCUS} ${
                on
                  ? "bg-sheet text-ink shadow-sm group-data-[placed]/track:bg-transparent group-data-[placed]/track:text-neutral-600 group-data-[placed]/track:shadow-none"
                  : "text-neutral-600"
              }`}
            >
              {option.label}
            </button>
          );
        })}
        <span
          aria-hidden="true"
          className={`sliding-ink pointer-events-none absolute inset-0 gap-[2px] text-ink ${roomy ? "p-1" : "p-[3px]"}`}
        >
          {options.map((option) => (
            <span key={option.value} className={setupPill(roomy)}>
              {option.label}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

interface ExportDialogProps {
  readonly title: string;
  readonly slug: string;
  /** Stands in for the trip's name in the file's name when it has none. */
  readonly cityName: string | null;
  readonly days: readonly PlannedDay[];
  /**
   * The dialog's way out, the close and Escape. On a phone's page, which the
   * bar of views goes away from, Escape alone.
   */
  readonly onClose: () => void;
  /**
   * A dialog over the whole window beside a preview of the sheets, which is
   * how a desk exports; or a page of its own, with the preview a screen of
   * its own opened from it, which is how a phone does, as the Export view in
   * the bar at the foot of its window.
   */
  readonly layout?: "dialog" | "page";
}

/**
 * The export, chosen beside a preview of what it will be.
 *
 * A layer over the whole viewport, under the deepest shadow: the choices
 * down the left and, on the right, the sheets
 * exactly as they will print, redrawn as each choice changes. First, the
 * days or the cover alone, which is the whole trip at a glance on one page.
 * Any days at all can be chosen, so one day, a run of days and the whole
 * trip are the same control rather than three; a cover in front of them;
 * what goes on each sheet; a sheet to write on after each day; and what the
 * file is called. There is one format, so the button names it and nothing asks.
 *
 * The preview is the file. The export is sent to the server, where a browser
 * of our own draws the same sheets with the same stylesheet and prints them,
 * and the file comes back as a download under the name chosen here, so what
 * was looked at and what comes out are one thing, and nothing of a print
 * window is in it. The browser's own print command still prints the preview
 * while the dialog is open: everything here but the sheets falls away and
 * they go to the printer at full size.
 *
 * A day with nothing on it cannot be chosen: a blank sheet is worse than no
 * sheet. Every other day is chosen to begin with, whichever day is open in
 * the panel, since the whole trip is what is most often handed over.
 * Escape closes the dialog, as does the scrim around it.
 */
export function ExportDialog({
  title,
  slug,
  cityName,
  days,
  onClose,
  layout = "dialog",
}: ExportDialogProps) {
  const titleId = useId();
  const setupId = useId();
  const nameErrorId = useId();
  const daysErrorId = useId();
  const emptyId = useId();
  const closeButton = useRef<HTMLButtonElement | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const asPage = layout === "page";
  const exportButton = useRef<HTMLButtonElement | null>(null);
  const cancelButton = useRef<HTMLButtonElement | null>(null);
  /** A phone's way past Saved, which stays until it is pressed. */
  const doneButton = useRef<HTMLButtonElement | null>(null);
  const preview = useRef<HTMLDivElement | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  /**
   * The choices beside the preview draw their own scrollbar, a line along
   * their edge over the padding there, as the day's list does, rather than
   * the browser's. The browser's takes its width out of the panel when the
   * choices run longer than it, which pushed everything in it left of centre
   * and narrowed the two columns of what to include, and gave it back when
   * they did not.
   */
  const watchChoices = useScrollBar("y");
  /** The column of choices beside the preview, held as well as watched for its bar. */
  const choices = useRef<HTMLDivElement | null>(null);
  const holdChoices = useCallback(
    (element: HTMLDivElement | null) => {
      choices.current = element;
      const letGo = watchChoices(element);
      return () => {
        choices.current = null;
        letGo?.();
      };
    },
    [watchChoices],
  );
  /**
   * The page setup, its line and its rows: last in a desk's column, and on a
   * phone's page over the way to the preview.
   */
  const setupBlock = useRef<HTMLDivElement | null>(null);
  const printable = days.filter((day) => day.plan.stops.length > 0);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(printable.slice(0, MOST_DAYS).map((day) => day.plan.id)),
  );
  /**
   * The cover alone, the trip at a glance, in place of the days. Everything
   * chosen for the days is kept as it was, set aside out of sight, for when
   * the days are wanted again.
   */
  const [coverOnly, setCoverOnly] = useState(false);
  /**
   * The one of the two the preview is drawn for, which takes up the switch's
   * once what the switch sets aside has slid (see below).
   */
  const [drawnCoverOnly, setDrawnCoverOnly] = useState(false);
  /** What the cover alone sets aside on a desk: the days and what the file includes. */
  const setAside = useRef<HTMLDivElement | null>(null);
  /** The dialog's switch between the two, whose pill slides to the one chosen. */
  const modes = useSlidingPill<HTMLDivElement>(
    MODES.findIndex((mode) => mode.coverOnly === coverOnly),
  );
  const [cover, setCover] = useState(DEFAULT_EXPORT.cover);
  const [map, setMap] = useState(DEFAULT_EXPORT.map);
  const [mapSize, setMapSize] = useState<MapSize>(DEFAULT_EXPORT.mapSize);
  const [notes, setNotes] = useState(DEFAULT_EXPORT.notes);
  const [legs, setLegs] = useState(DEFAULT_EXPORT.legs);
  const [addresses, setAddresses] = useState(DEFAULT_EXPORT.addresses);
  const [ruled, setRuled] = useState(DEFAULT_EXPORT.ruled);
  const [hours, setHours] = useState(DEFAULT_EXPORT.hours);
  const [stats, setStats] = useState(DEFAULT_EXPORT.stats);
  const [paper, setPaper] = useState<PaperSize>(DEFAULT_EXPORT.paper);
  const [orientation, setOrientation] = useState<Orientation>(DEFAULT_EXPORT.orientation);
  const [text, setText] = useState<TextSize>(DEFAULT_EXPORT.text);
  const [ink, setInk] = useState<Ink>(DEFAULT_EXPORT.ink);
  /** A name typed over the one the trip suggests, or null while the suggestion stands. */
  const [typedName, setTypedName] = useState<string | null>(null);
  /** How many sheets the request came to once laid out, by which request; null until then. */
  const [sheetsFor, setSheetsFor] = useState<{ readonly key: string; readonly count: number } | null>(
    null,
  );
  /** Where the export is: waiting to be asked for, being drawn, or just saved. */
  const [phase, setPhase] = useState<"idle" | "busy" | "done">("idle");
  /** How far along the bar is while the file is drawn, out of a hundred. */
  const [progress, setProgress] = useState(0);
  /** What the file was last saved as, said under Saved. */
  const [savedAs, setSavedAs] = useState("");
  /** The page setup, open under its line or folded to it. */
  const [setupOpen, setSetupOpen] = useState(false);

  /**
   * The page setup kept in sight as it unfolds. On a desk it is last in the
   * column, and on a phone near the foot of a long page, so its rows unfolded
   * under the foot, out of sight, and had to be scrolled to; on a phone, under
   * the bar of views. Now what it scrolls in goes on with them, frame by
   * frame, since it can only be scrolled as far as they have grown, so their
   * foot comes up into sight as they open and the line they open from goes up
   * ahead of them: a desk's column, and a phone's page, which keeps them clear
   * of the bar. They open over 200ms easing out, and the column or the page
   * moves with them over the same. Shutting them scrolls nothing: what is
   * under them closes up as they fold. Under reduced motion they are all
   * there at once, and are scrolled to at once.
   */
  useLayoutEffect(() => {
    const column = asPage ? frame.current : choices.current;
    const block = setupBlock.current;
    if (!setupOpen || column === null || block === null) {
      return;
    }
    // The rows' unfolding, begun by the stylesheet as they are opened, and
    // asked for now so it is there to be waited on; none under reduced motion.
    const unfolding = block.querySelector(".export-fold")?.getAnimations() ?? [];
    let step = 0;
    let shut = false;
    const follow = (): void => {
      bringIntoColumn(column, block);
      step = requestAnimationFrame(follow);
    };
    follow();
    // Done once it is done, or once it is stopped by the rows folding again.
    void Promise.allSettled(unfolding.map((motion) => motion.finished)).then(() => {
      cancelAnimationFrame(step);
      if (!shut) {
        bringIntoColumn(column, block);
      }
    });
    return () => {
      shut = true;
      cancelAnimationFrame(step);
    };
  }, [setupOpen, asPage]);
  /** Why the last export came back without a file, or null while there is nothing to say. */
  const [exportError, setExportError] = useState<string | null>(null);
  /** The export being drawn, so Cancel can call it off. */
  const asking = useRef<AbortController | null>(null);
  /** The name of the page at the top of the preview: "Day 2", "Cover", "Day 2 · notes". */
  const [onPage, setOnPage] = useState<string | null>(null);
  /** A phone's preview of the sheets, up over the whole window or not. */
  const [previewOpen, setPreviewOpen] = useState(false);
  /**
   * The preview on its way back out to the right, still up until it is out,
   * so the export it slides off is seen under it as it goes.
   */
  const [previewLeaving, setPreviewLeaving] = useState(false);
  /** Which of the sheets is in the middle of a phone's preview, counted from zero. */
  const [pageAt, setPageAt] = useState(0);
  /** The column a phone's preview scrolls the sheets down. */
  const pagesRow = useRef<HTMLDivElement | null>(null);
  const previewButton = useRef<HTMLButtonElement | null>(null);
  const previewBack = useRef<HTMLButtonElement | null>(null);
  const nameField = useRef<HTMLInputElement | null>(null);
  /** Where the keyboard goes once a phone's preview has gone, or nowhere. */
  const afterPreview = useRef<HTMLElement | null>(null);

  const picked = printable.filter((day) => chosen.has(day.plan.id));
  const allPicked = picked.length === printable.length && printable.length > 0;
  /** Nothing to put on paper: no day chosen, and not the cover alone either. */
  const nothing = !coverOnly && picked.length === 0;
  /** Nothing for the preview to draw, which follows the switch once it is still. */
  const nothingDrawn = !drawnCoverOnly && picked.length === 0;
  /** More days chosen than one file holds, which the server would refuse. */
  const tooMany = !coverOnly && picked.length > MOST_DAYS;

  /** Everything chosen, with the cover alone or with the days chosen. */
  const requestFor = (alone: boolean): ExportRequest => ({
    dayIds: alone ? [] : picked.map((day) => day.plan.id),
    cover: alone || cover,
    map,
    mapSize,
    notes,
    legs,
    addresses,
    ruled,
    hours,
    stats,
    paper,
    orientation,
    text,
    ink,
  });
  /** What the file is asked for with. */
  const request = requestFor(coverOnly);
  /** What the preview is drawn for: the same, but for the switch while it slides. */
  const drawnRequest = requestFor(drawnCoverOnly);
  const drawnKey = exportRequestKey(drawnRequest);
  /** How wide a sheet is drawn, which is what the preview scales down from. */
  const sheetWidth = sheetGeometry(paper, orientation).widthPx;
  const sheets = sheetsFor?.key === drawnKey ? sheetsFor.count : null;
  /** Where the preview fetches each day's map from: our own map route. */
  const maps = useMemo(() => dayMapSources(slug, days), [slug, days]);

  /**
   * What the file is saved as: the trip's name and which days are in the
   * file, unless a name has been typed over it.
   * The days are numbered from the whole trip rather than from the days
   * that can be printed, so an empty day between two full ones does not
   * shift the numbers away from the ones the tabs show.
   */
  const suggestedName = exportFileName({
    title,
    cityName,
    dayNumbers: days
      .map((day, at) => (chosen.has(day.plan.id) ? at + 1 : null))
      .filter((at): at is number => at !== null),
    available: printable.length,
    coverOnly,
  });
  /** What the file is saved as: the field's name, tidied as the suggestion is. */
  const fileName = tidyFileName(typedName ?? suggestedName);
  /** No name to save the file under: the field is empty, or holds only what tidying removes. */
  const nameError = fileName === "";
  const busy = phase === "busy";

  /**
   * Starts on the way out, so the keyboard lands on the way out too. A page
   * has none, and leaves the keyboard on the view that brought it up.
   */
  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  /**
   * The sheets are drawn at A4 and shrunk to whatever width the preview has.
   * Said to the stylesheet rather than held as state, since only the sheets
   * shrink: the copy of each day that is measured to deal the sheets stays
   * at the size it prints, in the same box.
   */
  useEffect(() => {
    const element = preview.current;
    if (element === null) {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width !== undefined && width > 0) {
        element.style.setProperty("--sheet-zoom", String(Math.min(1, width / sheetWidth)));
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [sheetWidth]);

  /**
   * Which page is at the top of the preview, to be named over it: the last
   * one whose top edge has reached the scroller's, read from the sheets as
   * they stand on screen, so the scale they are drawn at makes no odds.
   * Named again on every scroll, and once the sheets have been dealt.
   */
  const placeOnPage = useCallback((): void => {
    const element = scroller.current;
    if (element === null) {
      return;
    }
    const top = element.getBoundingClientRect().top;
    const pages = [...element.querySelectorAll<HTMLElement>(".printed-page")];
    const reached = pages.filter((page) => page.getBoundingClientRect().top - top <= 1);
    const current = reached[reached.length - 1] ?? pages[0];
    setOnPage(current?.dataset["label"] ?? null);
  }, []);

  /**
   * Where the preview was scrolled to when a choice was made, as a share of
   * how far it could scroll, so the sheets drawn for the choice open at the
   * same place rather than at the top. A share rather than a distance,
   * because a choice can make the sheets taller or shorter, and the same
   * share is the same part of the export either way. Noted the moment the
   * choice is made, before the old sheets go, since a scroller with nothing
   * in it has nowhere to be.
   */
  const keptPlace = useRef<number | null>(null);

  const keepPlace = useCallback((): void => {
    const element = scroller.current;
    if (element === null) {
      return;
    }
    const range = element.scrollHeight - element.clientHeight;
    keptPlace.current = range > 0 ? element.scrollTop / range : 0;
  }, []);

  /** A choice made with the place kept, and a switch flipped the same way. */
  const choose = useCallback(
    <T,>(set: (value: T) => void) =>
      (value: T): void => {
        keepPlace();
        set(value);
      },
    [keepPlace],
  );
  const flip = (set: (on: boolean) => void, on: boolean) => (): void => {
    keepPlace();
    set(!on);
  };

  /* Before the browser paints, so the sheets are never seen anywhere but
     where they were: the sheets are dealt, the count is said and the place
     put back all in the one frame. */
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element !== null && sheets !== null && keptPlace.current !== null) {
      element.scrollTop = keptPlace.current * (element.scrollHeight - element.clientHeight);
      keptPlace.current = null;
    }
    placeOnPage();
  }, [placeOnPage, drawnKey, sheets]);

  /**
   * The preview drawn for the switch's choice once the switch is still. The
   * sheets are laid out and dealt in one go, which holds the page up for 50
   * to 90ms, and drawn as the switch was pressed they held up the start of
   * its slide, and in Safari lost the first part of it, the pill's with it.
   * So the press moves the switch alone, and the sheets are drawn for it as
   * what it sets aside comes to rest, the pill's 250ms on, with the place in
   * them kept from that moment. Turned back before then, they are drawn
   * for what they already are, so not drawn again. Under reduced motion
   * nothing slides, and they are drawn at once.
   */
  useLayoutEffect(() => {
    const aside = setAside.current;
    // The room closing or opening and the slide, begun by the stylesheet
    // as the switch is turned; none under reduced motion.
    const sliding = aside === null ? [] : [aside, ...aside.children].flatMap((part) => part.getAnimations());
    let shut = false;
    // Done once it is done, or once the switch turned back has stopped it.
    void Promise.allSettled(sliding.map((motion) => motion.finished)).then(() => {
      if (!shut && drawnCoverOnly !== coverOnly) {
        keepPlace();
        setDrawnCoverOnly(coverOnly);
      }
    });
    return () => {
      shut = true;
    };
  }, [coverOnly, drawnCoverOnly, keepPlace]);

  /**
   * A phone's preview fits a page to the column it scrolls down: as wide as
   * the window less the room at either side, landscape or upright, the
   * pages one under the next. Said to the stylesheet before the browser
   * paints, so the sheets are never seen at their full size first, and again
   * whenever the column changes size.
   */
  useLayoutEffect(() => {
    const row = pagesRow.current;
    if (!previewOpen || row === null) {
      return;
    }
    const fit = (): void => {
      const width = row.clientWidth;
      if (width <= 0) {
        return;
      }
      const zoom = Math.max(0.05, (width - 2 * PAGE_SIDE) / sheetWidth);
      row.style.setProperty("--sheet-zoom", String(zoom));
      row.style.setProperty("--page-gap", `${String(PAGE_GAP)}px`);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, [previewOpen, sheetWidth]);

  /**
   * The keyboard goes to the way back as a phone's preview comes up, since it
   * is over everything, and once it has gone, to whatever the way out chose:
   * the button that opened it, or the file's name when that is why the file
   * could not go, or nowhere when the export has begun and has its own.
   */
  useEffect(() => {
    if (previewOpen) {
      previewBack.current?.focus();
      return;
    }
    afterPreview.current?.focus();
    afterPreview.current = null;
  }, [previewOpen]);

  /* The bar, moved on by the clock for as long as the file is being drawn. */
  useEffect(() => {
    if (phase !== "busy") {
      return;
    }
    const tick = setInterval(() => {
      setProgress((now) => now + (PROGRESS_CEILING - now) * PROGRESS_SHARE);
    }, PROGRESS_TICK_MS);
    return () => {
      clearInterval(tick);
    };
  }, [phase]);

  /*
   * The control that had the focus goes with the phase that drew it: Export
   * as the file is asked for, Cancel as it arrives or is called off. Or it
   * stays and is put out of reach, the field disabled and the column inert
   * while the file is drawn, which is where a browser that does not focus a
   * pressed button leaves it. Either way focus would fall to the page behind,
   * out of the dialog and out of reach of its Escape, so it is handed to
   * whatever stands in its place, or to the frame while nothing does. Focus
   * somewhere else in the dialog, still in reach, is left where it is.
   *
   * Only when the phase moves on, never as the export opens. A phone's page
   * opened by a tap that focused nothing, as an iPhone's tap does not, had
   * its Export taken for lost focus and focused, and the page opened
   * scrolled down to it rather than at its top.
   */
  const focusedPhase = useRef(phase);
  useEffect(() => {
    if (focusedPhase.current === phase) {
      return;
    }
    focusedPhase.current = phase;
    const active = document.activeElement;
    const lost =
      active === null ||
      active === document.body ||
      active === frame.current ||
      active.matches(":disabled") ||
      active.closest("[inert]") !== null;
    if (!lost) {
      return;
    }
    const next =
      phase === "busy"
        ? cancelButton.current
        : phase === "idle"
          ? exportButton.current
          : doneButton.current;
    if (next !== null && !next.disabled) {
      next.focus();
      return;
    }
    frame.current?.focus();
  }, [phase]);

  /**
   * Why there is no file, brought into sight on a phone as it is said. It comes
   * under the button, which is as far down the page as pressing the button
   * takes anyone, and the bar of views is over what is under it.
   */
  const refusal = useRef<HTMLParagraphElement | null>(null);
  useEffect(() => {
    if (exportError !== null) {
      refusal.current?.scrollIntoView({ block: "nearest" });
    }
  }, [exportError]);

  /* Closed while the file is drawn: the request is called off with the
     dialog, so no file arrives once it has gone, and the server stops. */
  useEffect(
    () => () => {
      asking.current?.abort();
    },
    [],
  );

  /* Saved is said for a moment, and then the button comes back. On a phone it
     stays until Done is pressed, as design 1b has it. */
  useEffect(() => {
    if (phase !== "done" || asPage) {
      return;
    }
    const back = setTimeout(() => {
      setPhase("idle");
      setProgress(0);
    }, SAVED_FOR_MS);
    return () => {
      clearTimeout(back);
    };
  }, [phase, asPage]);

  /**
   * The file, asked for and saved under the name in the field, which is the
   * name the dialog then says it was saved as. A sentence about why there is
   * no file is said under the button. Cancel calls the request off, which is
   * not a failure: the button simply comes back.
   */
  const exportPdf = async (): Promise<void> => {
    const controller = new AbortController();
    asking.current = controller;
    setExportError(null);
    setProgress(0);
    setPhase("busy");
    const outcome = await askForFile(request, slug, controller.signal);
    asking.current = null;
    if (outcome.kind === "file") {
      saveFile(outcome.file, `${fileName}.pdf`);
      setSavedAs(`${fileName}.pdf`);
      setProgress(100);
      setPhase("done");
      return;
    }
    if (outcome.kind === "refused") {
      setExportError(outcome.said);
    }
    setPhase("idle");
  };

  const toggleDay = (id: string): void => {
    keepPlace();
    const next = new Set(chosen);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setChosen(next);
  };

  /**
   * Everything, or nothing: the word beside the heading says Clear while
   * every day is chosen, whichever way the days came to be, and takes every
   * day off; otherwise it says Select all. A day is then chosen from nothing,
   * which reads as the choice it is; the export waits until one is.
   */
  const toggleAll = (): void => {
    keepPlace();
    setChosen(allPicked ? new Set() : new Set(printable.map((day) => day.plan.id)));
  };

  const dayWord = picked.length === 1 ? "day" : "days";
  const pageWord = sheets === 1 ? "page" : "pages";
  /** "3 pages", once the sheets have been dealt; nothing to say before. */
  const pageCount = sheets === null ? null : `${String(sheets)} ${pageWord}`;
  /**
   * What the file can carry or leave off, each as the export starts it: the
   * cover, the notes on stops and the notes pages to add, the rest on. Each
   * is a desk's pill, its word and glyph,
   * and a phone's switch, in design 1b's words at its place in the design's
   * order: its five first, then the three it has no row for. One list, so no
   * choice is ever offered on one and missing from the other.
   */
  const includes = [
    { label: "Cover page", Icon: BookOpenIcon, phone: "Cover page", phoneAt: 0, on: cover, set: setCover },
    { label: "Route map", Icon: MapIcon, phone: "Route map per day", phoneAt: 1, on: map, set: setMap },
    { label: "Stop notes", Icon: NoteIcon, phone: "Notes", phoneAt: 4, on: notes, set: setNotes },
    { label: "Travel", Icon: RouteIcon, phone: "Travel between stops", phoneAt: 5, on: legs, set: setLegs },
    { label: "Addresses", Icon: PinIcon, phone: "Addresses", phoneAt: 2, on: addresses, set: setAddresses },
    { label: "Opening hours", Icon: ClockIcon, phone: "Opening hours", phoneAt: 3, on: hours, set: setHours },
    { label: "Notes pages", Icon: NotebookIcon, phone: "Notes pages", phoneAt: 6, on: ruled, set: setRuled },
    { label: "Day summary", Icon: ChartIcon, phone: "Day summary", phoneAt: 7, on: stats, set: setStats },
  ];
  /** The same choices as a phone's switches, in the order the phone has them. */
  const switches = [...includes].sort((one, other) => one.phoneAt - other.phoneAt);
  /** Under a phone's heading: the trip's name, and its dates as the page's head writes them. */
  const first = days[0];
  const last = days[days.length - 1];
  const tripLine =
    first === undefined || last === undefined
      ? title
      : `${title} · ${formatTripDates(first.plan.date, last.plan.date)}`;
  /** The page setup, folded to one line: "A4 · Portrait · Colour". */
  const setupSummary = [
    labelOf(PAPERS, paper),
    labelOf(ORIENTATIONS, orientation),
    ink === "mono" ? "Black & white" : "Colour",
  ].join(" · ");
  /** Why the button is out of reach, read out with it: whichever reasons stand. */
  const unavailableBecause = [nothing ? emptyId : null, tooMany ? daysErrorId : null, nameError ? nameErrorId : null]
    .filter((id) => id !== null)
    .join(" ");
  /** The bar's share, as it is said beside the spinner. */
  const shown = Math.round(progress);

  const openPreview = (): void => {
    setPageAt(0);
    setPreviewLeaving(false);
    setPreviewOpen(true);
  };
  /**
   * The preview put away: it slides back out to the right, and once it is
   * out the keyboard goes back to the button that opened it.
   */
  const closePreview = (): void => {
    if (previewLeaving) {
      return;
    }
    afterPreview.current = previewButton.current;
    setPreviewLeaving(true);
  };
  /**
   * Export from the preview, which goes as the file is asked for, so the
   * bar is seen filling on the page under it as the preview slides off it.
   * With no name to save it under, the preview goes and the keyboard goes to
   * the name, where that is said.
   */
  const exportFromPreview = (): void => {
    if (previewLeaving) {
      return;
    }
    if (nameError) {
      afterPreview.current = nameField.current;
      setPreviewLeaving(true);
      return;
    }
    afterPreview.current = null;
    setPreviewLeaving(true);
    void exportPdf();
  };
  /** Which sheet is nearest the middle of the preview's column, for the count over it. */
  const notePage = (): void => {
    const row = pagesRow.current;
    if (row === null) {
      return;
    }
    const box = row.getBoundingClientRect();
    const middle = box.top + box.height / 2;
    let nearest = 0;
    let closest = Number.POSITIVE_INFINITY;
    row.querySelectorAll<HTMLElement>(".printed-page").forEach((page, index) => {
      const at = page.getBoundingClientRect();
      const off = Math.abs(at.top + at.height / 2 - middle);
      if (off < closest) {
        closest = off;
        nearest = index;
      }
    });
    setPageAt(nearest);
  };

  if (asPage) {
    return (
      <>
        {/*
         * A phone's Export view, drawn to the Export tab of design 1b of
         * "PlanToGo iPhone": a page of its own over the whole window, under
         * the bar of views, which stays and says Export is the view on show.
         * Laid out as the design lays it out: the heading over the trip's
         * name and dates, the days five across, what the file includes as a
         * card of switches, the page setup folded to its line, the way to
         * the preview, the file's name, and the button. The choices are the
         * dialog's own less the switch between the full trip and the cover,
         * which the design has no place for; the three the design has no
         * switch for follow its five on the same card. The sheets are laid
         * out unseen below until the preview is opened, for how many pages
         * the export comes to and for the browser's own print command.
         *
         * Nothing here is a dialog: no scrim, no close. The bar of views is
         * the way to anywhere else, and Escape goes back to the day.
         *
         * The page scrolls in its own box, so whatever the box brings into
         * view, the file's name as it takes the cursor, is brought to clear
         * of the bar floating over its foot rather than under it.
         */}
        <div
          ref={frame}
          tabIndex={-1}
          role="region"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              onClose();
            }
          }}
          className="fixed inset-0 z-20 scroll-pt-4 scroll-pb-[calc(104px+env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain bg-paper outline-none lg:hidden print:hidden"
        >
          {/* Scrolled to its end, its last line stands 16px clear of the bar
              of views, as the day's does on the Plan view: the bar stands as
              far off the window's foot as the phone's own edge asks, 20px at
              least, and is 54px tall. */}
          <div className="mx-auto max-w-[640px] px-5 pt-4 pb-[calc(max(20px,env(safe-area-inset-bottom))+70px)]">
            <h1 id={titleId} className="pt-[10px] font-display text-headline text-ink">
              Export PDF
            </h1>
            {/* Which trip the file is of: its name, and its dates as the
                page's head writes them. */}
            <p className="mt-1 text-small/[1.3] font-medium text-ink-muted tabular-nums">{tripLine}</p>

            {/* Faded and out of reach from the moment the file is asked for
                until Done is pressed, so nothing is changed under an export
                already asked for. */}
            <div inert={phase !== "idle"} className={phase === "idle" ? "" : "opacity-50"}>
              <div className="mt-[26px] flex items-center gap-2">
                <p className="flex-1 text-body/none font-bold text-ink">Days</p>
                {/* Drawn at its words' size, so the row stays the heading's
                    height. It answers a finger over the room above it and to
                    either side, forty two tall, and stops short of the days
                    under it, which answer fingers of their own. */}
                <button
                  type="button"
                  onClick={toggleAll}
                  className={`relative -my-2 -mr-1 rounded-pill px-1 py-2 text-small/none font-bold text-terracotta-800 after:absolute after:-inset-x-[6px] after:-top-[12px] after:-bottom-px hover:text-terracotta-900 ${FOCUS}`}
                >
                  {allPicked ? "Clear" : "Select all"}
                </button>
              </div>
              {/* Five across, each day its number over its date over its
                  city, as a day's card in the strip is, filled in the
                  accent's deepest brown while it is in the file. A day with
                  nothing on it is dashed and cannot be chosen: a blank sheet
                  is worse than no sheet. */}
              <div className="mt-[10px] grid grid-cols-5 gap-[6px]">
                {days.map((day, index) => {
                  const on = chosen.has(day.plan.id);
                  const empty = day.plan.stops.length === 0;
                  return (
                    <button
                      key={day.plan.id}
                      type="button"
                      aria-pressed={on}
                      disabled={empty}
                      title={empty ? "No stops planned" : undefined}
                      aria-label={`Day ${String(index + 1)}, ${formatDayTab(day.plan.date)}${
                        day.plan.city === null ? "" : `, ${day.plan.city.name}`
                      }`}
                      onClick={() => {
                        toggleDay(day.plan.id);
                      }}
                      className={`flex min-w-0 flex-col items-center gap-[5px] rounded-panel border-[1.5px] px-[2px] py-[11px] ${TOGGLE_MOTION} ${FOCUS} ${
                        empty
                          ? "cursor-not-allowed border-dashed border-neutral-300 text-neutral-400"
                          : on
                            ? "border-terracotta-800 bg-terracotta-800 text-paper"
                            : "border-rule bg-paper-raised text-ink"
                      }`}
                    >
                      <span className="text-label/none font-bold uppercase opacity-80">
                        {`Day ${String(index + 1)}`}
                      </span>
                      <span className="text-body/none font-bold tabular-nums">
                        {formatDayTab(day.plan.date)}
                      </span>
                      {day.plan.city === null ? null : (
                        <span className="max-w-full truncate px-1 text-label/none font-medium opacity-75">
                          {day.plan.city.name}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div aria-live="polite">
                {tooMany ? (
                  <p
                    id={daysErrorId}
                    className="mt-3 flex items-start gap-[6px] text-small/[1.3] font-semibold text-terracotta-800"
                  >
                    <AlertIcon size={14} strokeWidth={2.75} className="mt-[2px] shrink-0" />
                    <span>
                      {`${String(picked.length)} days are chosen and one file holds ${String(MOST_DAYS)}. Choose ${String(picked.length - MOST_DAYS)} fewer to export.`}
                    </span>
                  </p>
                ) : null}
              </div>

              {/* What the file includes, a switch to a row on one card of
                  raised paper, as design 1b lists them: the accent's track
                  with the knob at its end while on, a quiet one while off.
                  Turned, the knob slides to its other end as the track takes
                  its other colour, over the sliding pills' 250ms on their
                  curve, so a switch is seen to be thrown rather than swapped
                  for another; at once for whoever asks for less motion. */}
              <p className="mt-[26px] text-body/none font-bold text-ink">Include</p>
              <div className="mt-2 rounded-card bg-paper-raised px-4 py-1">
                {switches.map(({ phone, on, set }) => (
                  <button
                    key={phone}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => {
                      set(!on);
                    }}
                    className={`flex w-full items-center gap-3 py-[13px] text-left text-ink ${FOCUS}`}
                  >
                    <span className="min-w-0 flex-1 text-place/[1.2] font-semibold">{phone}</span>
                    <span
                      aria-hidden="true"
                      className={`relative h-7 w-[46px] shrink-0 rounded-pill transition-colors duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${on ? "bg-terracotta" : "bg-ink/18"}`}
                    >
                      <span
                        className={`absolute top-[3px] left-[3px] h-[22px] w-[22px] rounded-pill bg-sheet shadow-sm transition-transform duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          on ? "translate-x-[18px]" : ""
                        }`}
                      />
                    </span>
                  </button>
                ))}
              </div>

              {/* The paper, folded to the line saying it, on a card drawn as
                  the preview's is, opening to a track of pills for each thing
                  about it, the page going on with them as they open so they
                  open into sight, clear of the bar of views. */}
              <div ref={setupBlock} className="mt-[18px]">
                <button
                  type="button"
                  aria-expanded={setupOpen}
                  aria-controls={setupId}
                  onClick={() => {
                    setSetupOpen(!setupOpen);
                  }}
                  className={`flex w-full items-center gap-[14px] rounded-card border-[1.5px] border-rule bg-paper-raised px-4 py-[14px] text-left hover:bg-terracotta-100 ${FOCUS}`}
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
                    <span className="text-place/none font-bold text-ink">Page setup</span>
                    <span className="text-small/[1.2] font-medium text-ink-muted">{setupSummary}</span>
                  </span>
                  <ChevronDownIcon
                    size={18}
                    strokeWidth={2.75}
                    className={`shrink-0 text-ink transition-transform duration-200 ease-out motion-reduce:transition-none ${setupOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {/* Unfolding from the card and folding back into it (see
                    export-dialog.css). The rows' room is inside the part that
                    folds, which keeps none of its own, so folded it is nothing. */}
                <div className="export-fold" data-open={setupOpen ? "" : undefined}>
                  <div>
                    <div id={setupId} className="flex flex-col gap-[10px] px-[2px] pt-[14px] pb-[2px]">
                      <SetupRow title="Paper" options={PAPERS} value={paper} onChange={setPaper} roomy />
                      <SetupRow
                        title="Layout"
                        options={ORIENTATIONS}
                        value={orientation}
                        onChange={setOrientation}
                        roomy
                      />
                      <SetupRow title="Map" options={SIZES} value={mapSize} onChange={setMapSize} roomy />
                      <SetupRow title="Text" options={SIZES} value={text} onChange={setText} roomy />
                      <SetupRow title="Ink" options={INKS} value={ink} onChange={setInk} roomy />
                    </div>
                  </div>
                </div>
              </div>

              {/* The way to the sheets, as design 1b draws it: a card with a
                  page in small at its front, a bar of the accent over the map
                  and two lines of ink, the word and how many pages the export
                  comes to, and a chevron saying it opens. */}
              <button
                ref={previewButton}
                type="button"
                aria-haspopup="dialog"
                disabled={nothing}
                onClick={openPreview}
                className={`mt-[18px] flex w-full items-center gap-[14px] rounded-card border-[1.5px] border-rule bg-paper-raised py-3 pr-4 pl-3 text-left hover:bg-terracotta-100 disabled:opacity-45 disabled:hover:bg-paper-raised ${FOCUS}`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-[68px] w-[50px] shrink-0 flex-col gap-1 rounded-[6px] bg-sheet px-[6px] py-2 shadow-sm"
                >
                  <span className="h-[5px] w-[60%] rounded-[2px] bg-terracotta" />
                  <span className="h-4 w-full rounded-[3px] bg-sage-200" />
                  <span className="h-[3px] w-[85%] rounded-[2px] bg-ink/20" />
                  <span className="h-[3px] w-[70%] rounded-[2px] bg-ink/20" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
                  <span className="text-place/none font-bold text-ink">Preview</span>
                  <span className="text-small/[1.2] font-medium text-ink-muted tabular-nums">
                    {nothing ? "No days chosen" : (pageCount ?? "Laying out the pages")}
                  </span>
                </span>
                <ChevronRightIcon size={18} strokeWidth={2.75} className="shrink-0 text-ink" />
              </button>

              <p className="mt-6 text-body/none font-bold text-ink">File name</p>
              {/* The name, with .pdf after it, in a field shaped as a pill on
                  the sheet's white. Its own edge turning terracotta is the
                  focus, as on every other text field. 16px, since iOS zooms the
                  page into any field set smaller as it takes the cursor. */}
              <div
                className={`mt-[10px] flex min-h-[50px] items-center gap-1 rounded-pill border-[1.5px] bg-sheet px-[18px] ${
                  nameError ? "border-terracotta-700" : "border-rule focus-within:border-terracotta"
                }`}
              >
                <input
                  ref={nameField}
                  type="text"
                  maxLength={LONGEST_FILE_NAME}
                  aria-label="File name"
                  aria-invalid={nameError}
                  aria-describedby={nameError ? nameErrorId : undefined}
                  placeholder="File name"
                  value={typedName ?? suggestedName}
                  onChange={(event) => {
                    setTypedName(event.target.value);
                  }}
                  className="min-w-0 flex-1 border-0 bg-transparent py-[15px] text-[16px]/none font-medium text-ink outline-none placeholder:text-ink-faint"
                />
                <span className="shrink-0 text-[16px]/none font-medium text-ink-faint">.pdf</span>
              </div>
              {/* Under the field, where the page has room for it, read out once
                  the typing pauses rather than cutting in on it. */}
              <div id={nameErrorId} aria-live="polite">
                {nameError ? (
                  <p className="mt-[9px] ml-4 flex items-center gap-[6px] text-small/[1.2] font-semibold text-terracotta-800">
                    <AlertIcon size={14} strokeWidth={2.75} className="shrink-0" />
                    No file name. Type one to export.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-6">
              {phase === "idle" ? (
                <button
                  ref={exportButton}
                  type="button"
                  disabled={nothing || tooMany || nameError}
                  aria-describedby={unavailableBecause === "" ? undefined : unavailableBecause}
                  onClick={() => {
                    void exportPdf();
                  }}
                  className={`flex w-full items-center justify-center gap-[9px] rounded-pill border border-transparent bg-terracotta px-5 py-4 text-place/none font-bold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-terracotta ${FOCUS}`}
                >
                  <DownloadIcon size={18} strokeWidth={2.75} />
                  <span>
                    Export PDF
                    {pageCount === null ? null : <span className="font-medium opacity-80"> · {pageCount}</span>}
                  </span>
                </button>
              ) : null}

              {/* While the file is drawn, a card saying so with a bar filling
                  under the words, and Cancel at the end of them, where Done
                  is once the file is saved. Only the words are read out,
                  once, rather than every step of the bar. */}
              {phase === "busy" ? (
                <div className="flex flex-col gap-[10px] rounded-card bg-paper-raised px-[18px] py-4">
                  <div className="flex items-center gap-3">
                    <p role="status" className="min-w-0 flex-1 truncate text-body/[1.3] font-bold text-ink">
                      {`Creating ${fileName}.pdf`}
                    </p>
                    <button
                      ref={cancelButton}
                      type="button"
                      onClick={() => {
                        asking.current?.abort();
                      }}
                      className={`-my-2 -mr-1 shrink-0 rounded-pill px-1 py-2 text-body/none font-bold text-terracotta-800 hover:text-terracotta-900 ${FINGER_ROOM} ${FOCUS}`}
                    >
                      Cancel
                    </button>
                  </div>
                  <span aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-ink/8">
                    <span
                      className="block h-full rounded-pill bg-terracotta transition-[width] duration-150 ease-linear motion-reduce:transition-none"
                      style={{ width: `${String(shown)}%` }}
                    />
                  </span>
                </div>
              ) : null}

              {/* Saved, on a card of sage with its tick on a disc, until Done
                  puts the button back. */}
              {phase === "done" ? (
                <div className="flex items-center gap-3 rounded-card bg-sage-100 py-4 pr-4 pl-[18px]">
                  <span
                    aria-hidden="true"
                    className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-pill bg-sage-600 text-paper"
                  >
                    <CheckIcon size={16} strokeWidth={2.75} />
                  </span>
                  <p role="status" className="min-w-0 flex-1 text-body/[1.35] font-semibold text-sage-900">
                    {/* Not where it went: the browser decides that, and on
                        a phone it may ask first. */}
                    {`Saved ${savedAs}`}
                  </p>
                  <button
                    ref={doneButton}
                    type="button"
                    onClick={() => {
                      setPhase("idle");
                      setProgress(0);
                    }}
                    className={`-my-2 shrink-0 rounded-pill px-1 py-2 text-body/none font-bold text-sage-900 ${FINGER_ROOM} ${FOCUS}`}
                  >
                    Done
                  </button>
                </div>
              ) : null}
            </div>

            {/* Why the button is out of reach with nothing chosen, said where
                the dialog's preview says it. */}
            {nothing ? (
              <p id={emptyId} className="mt-[10px] text-center text-small text-ink-muted">
                Nothing to export until a day is chosen.
              </p>
            ) : null}

            {exportError === null ? null : (
              <p
                ref={refusal}
                role="alert"
                className="mt-[10px] ml-4 flex items-start gap-[6px] text-small/[1.3] font-semibold text-terracotta-800"
              >
                <AlertIcon size={14} strokeWidth={2.75} className="mt-[2px] shrink-0" />
                <span>{exportError}</span>
              </p>
            )}
          </div>
        </div>

        {/*
         * The sheets, and the preview of them that design 1b opens from its
         * card: over the whole window and the bar of views, on the sunken
         * ground the desk's preview stands on, Back, which page is in the
         * middle of how many and Export across the top, and the pages one
         * under the next in a column that scrolls down to the window's
         * foot, as a phone shows a document. Export goes from
         * here and leaves the bar filling on the page. Escape puts it away.
         *
         * It comes in from the window's right edge, as a page a phone goes
         * on to does, which the chevron on the card that opens it says it
         * will, and goes back out the same way, however it is put away. It
         * is taken down when it is out.
         *
         * The sheets are the one set, laid out unseen for their count while
         * the preview is down and shown in its row while it is up, so they
         * are never dealt twice. Down, nothing round them draws a box, and
         * they lie where the page's own would.
         */}
        <div
          role={previewOpen ? "dialog" : undefined}
          aria-modal={previewOpen ? true : undefined}
          aria-label={previewOpen ? "Preview of the export" : undefined}
          // Up, it takes the keyboard from a press anywhere in it that lands
          // on nothing that takes it itself, a page, so Escape still reaches
          // it rather than the page behind.
          tabIndex={previewOpen ? -1 : undefined}
          onKeyDown={(event) => {
            if (previewOpen && event.key === "Escape") {
              event.preventDefault();
              closePreview();
            }
          }}
          onAnimationEnd={(event) => {
            // Only its own going, not a sheet's or a spinner's inside it.
            if (event.target === event.currentTarget && previewLeaving) {
              setPreviewLeaving(false);
              setPreviewOpen(false);
            }
          }}
          className={
            previewOpen
              ? `export-dialog fixed inset-0 z-50 flex flex-col bg-paper-sunken outline-none lg:hidden ${
                  previewLeaving ? "export-preview-leaving" : "export-preview-arriving"
                }`
              : "contents"
          }
        >
          {/* Across the top, as design 1b has it: the way back, which page
              is in the middle of how many, and Export, which goes from here.
              The way back is a chevron pointing where the preview goes and
              the word for it, as a phone's page a step on says it; a chevron
              alone would be an icon standing in for a word. */}
          {previewOpen ? (
            <div className="export-chrome flex shrink-0 items-center gap-2 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-[10px]">
              <button
                ref={previewBack}
                type="button"
                onClick={closePreview}
                className={`-ml-2 flex shrink-0 items-center gap-0.5 rounded-pill py-3 pr-1 pl-0.5 text-body/none font-bold text-terracotta-800 hover:text-terracotta-900 ${FINGER_ROOM} ${FOCUS}`}
              >
                <ChevronLeftIcon size={20} strokeWidth={2.75} className="shrink-0" />
                Back
              </button>
              <p
                aria-live="polite"
                className="min-w-0 flex-1 truncate text-center text-body/none font-bold text-ink tabular-nums"
              >
                {sheets === null ? "" : `Page ${String(Math.min(pageAt + 1, sheets))} of ${String(sheets)}`}
              </p>
              <button
                type="button"
                disabled={tooMany}
                onClick={exportFromPreview}
                className={`shrink-0 rounded-pill bg-terracotta px-4 py-[10px] text-body/none font-bold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-terracotta ${FINGER_ROOM} ${FOCUS}`}
              >
                Export
              </button>
            </div>
          ) : null}

          <div
            ref={pagesRow}
            onScroll={previewOpen ? notePage : undefined}
            className={
              previewOpen
                ? "export-scroll export-pages min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
                : "contents"
            }
          >
            {nothingDrawn ? null : (
              <PrintedTrip
                key={drawnKey}
                title={title}
                days={days}
                maps={maps}
                request={drawnRequest}
                visible={previewOpen}
                onSheets={(count) => {
                  setSheetsFor({ key: drawnKey, count });
                }}
              />
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
          return;
        }
        // Over the whole page, so the keys go round it rather than on into
        // the map behind it.
        keepTabInside(event);
      }}
      className="export-dialog fixed inset-0 z-50 flex items-stretch justify-center lg:p-7"
    >
      {/* The page behind, dimmed and closing the dialog when clicked. */}
      <div aria-hidden="true" onClick={onClose} className="export-scrim absolute inset-0 bg-ink/40" />

      <div
        ref={frame}
        tabIndex={-1}
        className="export-frame relative flex w-full max-w-[1120px] flex-col overflow-hidden bg-paper-raised shadow-lg outline-none lg:rounded-panel"
      >
        <header className="export-chrome flex shrink-0 items-center gap-4 px-6 pt-5 pb-[18px]">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-display text-title text-ink">
              Export your plan
            </h2>
          </div>
          <button
            type="button"
            ref={closeButton}
            aria-label="Close"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-pill border border-rule text-ink-muted hover:bg-neutral-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
          >
            <CloseIcon size={17} strokeWidth={2.75} />
          </button>
        </header>

        <div className="export-body flex min-h-0 flex-1 flex-col border-t border-rule lg:flex-row">
          <aside className="export-chrome flex max-h-[55%] shrink-0 flex-col border-b border-rule lg:max-h-none lg:w-[320px] lg:border-r lg:border-b-0">
            {/* Faded and out of reach while the file is drawn, so nothing is
                changed under an export already asked for. What is brought
                into sight in it stands inside the room its padding keeps. */}
            <div
              ref={holdChoices}
              inert={busy}
              className={`scroll-line min-h-0 flex-1 scroll-pt-[22px] scroll-pb-[18px] overflow-y-auto px-5 pt-[22px] pb-[18px] ${busy ? "opacity-45" : ""}`}
            >
              {/* One pill of terracotta 800 for the switch, slid to the one
                  chosen as the bar of views' pill is on a phone, its words
                  in sheet wherever it has got to and the rest neutral 700.
                  The one chosen paints its own until the pill is placed. */}
              <div
                ref={modes}
                role="radiogroup"
                aria-label="What to export"
                className="group/modes relative flex gap-[3px] rounded-pill bg-neutral-200 p-1"
              >
                <span aria-hidden="true" className="sliding-pill rounded-pill bg-terracotta-800 shadow-sm" />
                {MODES.map((mode) => {
                  const on = mode.coverOnly === coverOnly;
                  return (
                    <button
                      key={mode.label}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      // The place in the preview is kept as it is drawn
                      // for the choice, once the switch is still.
                      onClick={() => {
                        setCoverOnly(mode.coverOnly);
                      }}
                      className={`${MODE} relative ${FOCUS} ${
                        on
                          ? "bg-terracotta-800 text-sheet shadow-sm group-data-[placed]/modes:bg-transparent group-data-[placed]/modes:text-neutral-700 group-data-[placed]/modes:shadow-none"
                          : "text-neutral-700"
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
                <span
                  aria-hidden="true"
                  className="sliding-ink pointer-events-none absolute inset-0 gap-[3px] p-1 text-sheet"
                >
                  {MODES.map((mode) => (
                    <span key={mode.label} className={MODE}>
                      {mode.label}
                    </span>
                  ))}
                </span>
              </div>

              {/* The full trip's own: the cover alone chosen, they slide out
                  to the left as their room closes up, and back in as the
                  full trip is chosen again (see export-dialog.css). */}
              <div
                ref={setAside}
                className="export-set-aside"
                data-set-aside={coverOnly ? "" : undefined}
                inert={coverOnly}
              >
                <div>
                  <div className="mt-[26px]">
                    <div className="flex items-baseline gap-2">
                      <p className={`flex-1 ${GROUP}`}>Days</p>
                      <button
                        type="button"
                        onClick={toggleAll}
                        // Ten over and under the word on a phone, inside the
                        // room the heading keeps, so a finger finds it.
                        className={`-mx-[6px] -my-1 rounded-pill px-[6px] py-1 text-[12.5px]/none font-bold text-terracotta-700 hover:text-terracotta-900 max-lg:-my-[10px] max-lg:py-[10px] ${FOCUS}`}
                      >
                        {allPicked ? "Clear" : "Select all"}
                      </button>
                    </div>
                    {/* Five across, each day its weekday over its date. A day
                        with nothing on it is dashed and cannot be chosen: a
                        blank sheet is worse than no sheet. */}
                    <div className="mt-3 grid grid-cols-5 gap-[6px]">
                      {days.map((day, index) => {
                        const on = chosen.has(day.plan.id);
                        const empty = day.plan.stops.length === 0;
                        const chip = formatDayChip(day.plan.date);
                        return (
                          <button
                            key={day.plan.id}
                            type="button"
                            aria-pressed={on}
                            disabled={empty}
                            title={empty ? "No stops planned" : undefined}
                            aria-label={`Day ${String(index + 1)}, ${formatDayTab(day.plan.date)}`}
                            onClick={() => {
                              toggleDay(day.plan.id);
                            }}
                            className={`flex flex-col items-center gap-1 rounded-chip border-[1.5px] pt-2 pb-[9px] ${TOGGLE_MOTION} ${FOCUS} ${
                              empty
                                ? "cursor-not-allowed border-dashed border-neutral-300 text-neutral-400"
                                : on
                                  ? "border-terracotta-800 bg-terracotta-800 text-sheet"
                                  : "border-neutral-300 text-neutral-700"
                            }`}
                          >
                            <span className="text-label font-semibold opacity-80">{chip.weekday}</span>
                            <span className="text-[16px]/none font-bold">{chip.day}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div aria-live="polite">
                      {tooMany ? (
                        <p
                          id={daysErrorId}
                          className="mt-3 flex items-start gap-[6px] text-[12.5px]/[1.3] font-semibold text-terracotta-800"
                        >
                          <AlertIcon size={14} strokeWidth={2.75} className="mt-px shrink-0" />
                          <span>
                            {`${String(picked.length)} days are chosen and one file holds ${String(MOST_DAYS)}. Choose ${String(picked.length - MOST_DAYS)} fewer to export.`}
                          </span>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-[26px]">
                    <p className={GROUP}>Include</p>
                    <div className="mt-3 grid grid-cols-2 gap-[6px]">
                      {includes.map(({ label, Icon, on, set }) => (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={on}
                          onClick={flip(set, on)}
                          className={`flex items-center gap-2 rounded-chip border-[1.5px] px-[11px] py-[10px] text-left text-[12.5px]/[1.15] font-semibold ${TOGGLE_MOTION} ${FOCUS} ${
                            on
                              ? "border-terracotta-300 bg-terracotta-100 text-terracotta-900"
                              : "border-neutral-200 text-neutral-500"
                          }`}
                        >
                          <Icon size={16} strokeWidth={2.75} className="shrink-0" />
                          {/* On one line, as every toggle is: the longest,
                              Opening hours, is a pixel wider than the room
                              beside its glyph, and takes it from the padding
                              rather than breaking onto a second line. */}
                          <span className="min-w-0 whitespace-nowrap">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* The paper, folded to one line saying it, and opening to a
                  track of pills for each thing about it, the column going on
                  with them as they open so they open into sight. */}
              <div ref={setupBlock} className="mt-[26px]">
                <button
                  type="button"
                  aria-expanded={setupOpen}
                  aria-controls={setupId}
                  onClick={() => {
                    setSetupOpen(!setupOpen);
                  }}
                  className={`flex w-full items-center gap-[10px] rounded-chip bg-neutral-100 px-[14px] py-3 text-left hover:bg-neutral-200 ${FOCUS}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block ${GROUP}`}>Page setup</span>
                    <span className="mt-[5px] block text-[12.5px]/[1.2] font-medium text-neutral-600">
                      {setupSummary}
                    </span>
                  </span>
                  <ChevronDownIcon
                    size={16}
                    strokeWidth={2.75}
                    className={`shrink-0 text-neutral-600 transition-transform duration-200 ease-out motion-reduce:transition-none ${setupOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {/* Unfolding from the line and folding back into it (see
                    export-dialog.css). The rows' room is inside the part that
                    folds, which keeps none of its own, so folded it is nothing. */}
                <div className="export-fold" data-open={setupOpen ? "" : undefined}>
                  <div>
                    <div id={setupId} className="flex flex-col gap-[10px] px-[2px] pt-[14px] pb-[2px]">
                      <SetupRow title="Paper" options={PAPERS} value={paper} onChange={choose(setPaper)} />
                      <SetupRow
                        title="Layout"
                        options={ORIENTATIONS}
                        value={orientation}
                        onChange={choose(setOrientation)}
                      />
                      {/* The full trip's own too, set aside with the days, and
                          the gap over it closing up with its room. */}
                      <div
                        className="export-set-aside [--aside-gap:10px]"
                        data-set-aside={coverOnly ? "" : undefined}
                        inert={coverOnly}
                      >
                        <div>
                          <SetupRow title="Map" options={SIZES} value={mapSize} onChange={choose(setMapSize)} />
                        </div>
                      </div>
                      <SetupRow title="Text" options={SIZES} value={text} onChange={choose(setText)} />
                      <SetupRow title="Ink" options={INKS} value={ink} onChange={choose(setInk)} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 border-t border-neutral-200 px-5 pt-[14px] pb-[18px]">
              <div className="relative">
                {/* The name, with .pdf after it, in a field shaped as a pill.
                    Its own edge turning terracotta is the focus, as on every
                    other text field, so no ring is drawn around it as well. */}
                <div
                  className={`flex items-center gap-1 rounded-pill border-[1.5px] bg-sheet px-4 ${
                    nameError ? "border-terracotta-700" : "border-neutral-300 focus-within:border-terracotta"
                  } ${busy ? "opacity-45" : ""}`}
                >
                  <input
                    type="text"
                    maxLength={LONGEST_FILE_NAME}
                    aria-label="File name"
                    aria-invalid={nameError}
                    aria-describedby={nameError ? nameErrorId : undefined}
                    placeholder="File name"
                    value={typedName ?? suggestedName}
                    disabled={busy}
                    onChange={(event) => {
                      setTypedName(event.target.value);
                    }}
                    // 16px on a phone, where iOS zooms the page into any
                    // field set smaller as it takes the cursor, and the .pdf
                    // after it with it.
                    className="min-w-0 flex-1 border-0 bg-transparent py-[11px] text-body/none font-medium text-ink outline-none placeholder:text-ink-faint max-lg:text-[16px]"
                  />
                  <span className="shrink-0 text-body/none font-medium text-neutral-500 max-lg:text-[16px]">
                    .pdf
                  </span>
                </div>
                {/* Polite, and in a region that is always there, so it is read
                    out once the typing pauses rather than cutting in on it. It
                    hangs off the field as every field's bubble does, above
                    rather than below so it does not cover the button, and over
                    the column, so no room is kept for it and neither the field
                    nor the button moves when it comes and goes. */}
                <div id={nameErrorId} aria-live="polite">
                  {nameError ? (
                    <Notice shape="bubble" hangs="above" className="left-0 flex max-w-full items-center gap-[6px]">
                      <AlertIcon size={14} strokeWidth={2.75} className="shrink-0" />
                      No file name. Type one to export.
                    </Notice>
                  ) : null}
                </div>
              </div>

              <div className="mt-3">
                {phase === "idle" ? (
                  <button
                    ref={exportButton}
                    type="button"
                    disabled={nothing || tooMany || nameError}
                    aria-describedby={unavailableBecause === "" ? undefined : unavailableBecause}
                    onClick={() => {
                      void exportPdf();
                    }}
                    className={`flex w-full items-center justify-center gap-[9px] rounded-pill border border-transparent bg-terracotta px-5 py-[14px] font-display text-[15px]/[1.2] font-bold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-terracotta ${FOCUS}`}
                  >
                    <DownloadIcon size={17} strokeWidth={2.75} />
                    <span>Export PDF</span>
                    {pageCount === null ? null : <span className="font-medium opacity-80">· {pageCount}</span>}
                  </button>
                ) : null}

                {/* While the file is drawn: a bar filling over its tint, with a
                    spinner and how far along it is. Only the words are read
                    out, once, rather than every step of the number. */}
                {phase === "busy" ? (
                  <>
                    <div role="status" className="relative h-12 overflow-hidden rounded-pill bg-terracotta-200">
                      <div
                        className="absolute inset-y-0 left-0 rounded-pill bg-terracotta transition-[width] duration-150 ease-linear motion-reduce:transition-none"
                        style={{ width: `${String(shown)}%` }}
                      />
                      <div className="relative flex h-full items-center justify-center gap-[9px] text-[15px]/none font-bold text-terracotta-900">
                        <LoaderIcon size={17} strokeWidth={2.75} className="export-spinner" />
                        <span>
                          Making PDF…<span aria-hidden="true"> {shown}%</span>
                        </span>
                      </div>
                    </div>
                    <button
                      ref={cancelButton}
                      type="button"
                      onClick={() => {
                        asking.current?.abort();
                      }}
                      className={`mt-[6px] flex w-full items-center justify-center rounded-pill border border-transparent px-[14px] py-[9px] font-display text-[13.5px]/[1.2] font-bold text-terracotta hover:bg-terracotta/10 active:bg-terracotta/18 ${FOCUS}`}
                    >
                      Cancel
                    </button>
                  </>
                ) : null}

                {phase === "done" ? (
                  <>
                    <div
                      role="status"
                      className="flex h-12 items-center justify-center gap-[9px] rounded-pill bg-sage-600 text-[15px]/none font-bold text-sheet"
                    >
                      <CheckIcon size={18} strokeWidth={2.75} />
                      <span>Saved</span>
                    </div>
                    <p className="mt-[9px] truncate text-center text-[12.5px]/[1.3] font-medium text-neutral-600">
                      {savedAs}
                      {pageCount === null ? "" : ` · ${pageCount}`}
                    </p>
                  </>
                ) : null}
              </div>

              {exportError === null ? null : (
                <p
                  role="alert"
                  className="mt-[10px] ml-[14px] flex items-start gap-[6px] text-[12.5px]/[1.3] font-semibold text-terracotta-800"
                >
                  <AlertIcon size={14} strokeWidth={2.75} className="mt-px shrink-0" />
                  <span>{exportError}</span>
                </p>
              )}
            </div>
          </aside>

          <div className="export-preview flex min-h-0 min-w-0 flex-1 flex-col bg-paper-sunken">
            {/* Above the sheets rather than among them, so it holds still
                while they scroll: what this is, what the export comes to,
                and which page is under the pointer as the sheets go by. */}
            <div className="export-chrome shrink-0 px-6 pt-5 pb-[10px]">
              <div className="flex items-center gap-[10px]">
                <p className={HEADING}>Preview</p>
                <span aria-hidden="true" className="h-px flex-1 bg-rule-strong/60" />
                <p className="text-meta/none text-ink-muted">
                  {drawnCoverOnly
                    ? `Cover only${pageCount === null ? "" : ` · ${pageCount}`}`
                    : picked.length === 0
                      ? "No days chosen"
                      : `${allPicked && picked.length > 1 ? "All " : ""}${String(picked.length)} ${dayWord}${pageCount === null ? "" : ` · ${pageCount}`}`}
                </p>
              </div>
              {/* Its height is kept while there is nothing to say, so the sheets
                  do not shift when the first name arrives. */}
              <p className="mt-[10px] ml-[2px] min-h-[10.5px] text-label font-semibold text-ink-faint">
                {nothingDrawn ? "" : (onPage ?? "")}
              </p>
            </div>

            <div
              ref={scroller}
              onScroll={placeOnPage}
              className="export-scroll scroll-quiet min-h-0 flex-1 overflow-y-auto px-6 pb-7"
            >
              {nothingDrawn ? (
                <p id={emptyId} className="py-10 text-center text-small text-ink-muted">
                  Nothing to show until a day is chosen.
                </p>
              ) : (
                <div ref={preview} className="export-sheets relative">
                  <PrintedTrip
                    key={drawnKey}
                    title={title}
                    days={days}
                    maps={maps}
                    request={drawnRequest}
                    visible={true}
                    onSheets={(count) => {
                      setSheetsFor({ key: drawnKey, count });
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
