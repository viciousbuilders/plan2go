"use client";

import { useEffect, useRef, useState } from "react";
import type { PlacePhoto } from "@/core/model/place";
import { CloseIcon } from "@/ui/icons";
import { keepTabInside } from "@/ui/keep-tab-inside";

/** A pill on the dark ground, in the paper the sheet is made of. */
const STEP =
  "rounded-pill bg-paper-raised/90 px-4 py-[9px] text-small/none font-semibold text-ink shadow-sm hover:bg-paper-raised disabled:opacity-45 disabled:hover:bg-paper-raised/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta";

/**
 * The window's chrome around the frame the picture is drawn in: the padding
 * either side, and above and below it the count, the close, the credit and
 * the two steps. What the picture cannot have.
 */
const FRAME_SIDES_PX = 40;
const FRAME_ENDS_PX = 140;

/**
 * How wide this picture will be drawn, in the browser's terms, so it can
 * weigh the choices in the set against the screen. A picture fits the frame
 * on whichever side it reaches first, so a tall one is bounded by the
 * window's height and not its width, and the width it is actually drawn at
 * is what decides which copy is worth fetching.
 */
function sizesFor(photo: PlacePhoto): string {
  const ratio = photo.width / photo.height;
  return `min(calc(100vw - ${String(FRAME_SIDES_PX)}px), calc((100vh - ${String(FRAME_ENDS_PX)}px) * ${String(ratio)}))`;
}

interface PhotoViewerProps {
  readonly placeName: string;
  readonly photos: readonly PlacePhoto[];
  /** Which of them is open, counted from zero. */
  readonly at: number;
  /** The picture at the plainest width the viewer draws, for a browser that cannot choose. */
  readonly urlFor: (at: number) => string;
  /**
   * The same picture at every width the viewer offers, as a source set, so
   * the browser fetches the one its screen can actually show.
   */
  readonly srcSetFor: (at: number) => string;
  /**
   * The same picture at the width the sheet drew it, when the sheet has drawn
   * it and the browser still holds it: something to look at while the larger
   * one is on its way. Null for one the sheet has not been scrolled to, which
   * would be fetched, and paid for, only to be replaced.
   */
  readonly sheetUrlFor: (at: number) => string | null;
  readonly onStep: (at: number) => void;
  readonly onClose: () => void;
}

/**
 * One of a place's pictures, as big as the window will have it.
 *
 * The strip on the sheet is for telling pictures apart, not for looking at
 * one, so a picture pressed there opens here, over everything, with the
 * next and the last a press or an arrow key away. It comes and goes at once,
 * as every panel in this product does. The ground is ink at most of its
 * strength, not black, and the controls are the paper the sheet is made of,
 * so this is still the same product with the lights down.
 *
 * The picture is fetched at this size when it is first opened, never before,
 * and the ones either side are left until they are stepped to. They used to be
 * fetched ahead, when a picture was paid for once ever. None is kept now, so
 * one fetched and not looked at is paid for and thrown away.
 *
 * Until it arrives the sheet's own copy stands in, scaled up from the width
 * the strip drew it at: the browser has that one already, so the picture is
 * there in the frame the press lands in and only sharpens afterwards. A
 * picture soft for a moment is worth more than a line of text saying one is
 * coming, which is what stood here and what DESIGN.md asks for in its place.
 * Stepped to a picture the strip never showed, there is no copy to stand in,
 * and the picture is drawn as it comes, on a frame already its own shape.
 */
export function PhotoViewer({
  placeName,
  photos,
  at,
  urlFor,
  srcSetFor,
  sheetUrlFor,
  onStep,
  onClose,
}: PhotoViewerProps) {
  /** Which picture has finished arriving, so a step shows the line and not the last one. */
  const [loaded, setLoaded] = useState<number | null>(null);
  /** Which picture did not come at this size, so its frame can say so. */
  const [failed, setFailed] = useState<number | null>(null);
  const closeButton = useRef<HTMLButtonElement | null>(null);
  const photo = photos[at];
  const count = photos.length;
  const shown = loaded === at;
  const standIn = shown ? null : sheetUrlFor(at);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  if (photo === undefined) {
    return null;
  }
  /** The same words for either copy: it is the same picture, only sharper. */
  const described = `${placeName}${photo.by === null ? "" : `, photographed by ${photo.by}`}`;
  /**
   * A box in the picture's own proportions, as large as the frame will hold
   * on whichever side it reaches first, and both copies fill it. The box is
   * what keeps the shape: the pictures were sized from their own width and
   * height once, brought down by a limit on each side, and a picture taller
   * than the frame was brought down in height alone and painted flattened,
   * which reads as a picture out of focus. The box is also what makes the
   * two copies the same size, so what replaces the stand-in replaces
   * nothing but the sharpness.
   */
  const ratio = photo.width / photo.height;
  const frame = {
    aspectRatio: `${String(photo.width)} / ${String(photo.height)}`,
    width: `min(100cqw, calc(100cqh * ${String(ratio)}))`,
  };
  const fills = "absolute inset-0 h-full w-full";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${placeName}, photo ${String(at + 1)} of ${String(count)}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        } else if (event.key === "ArrowLeft" && at > 0) {
          event.preventDefault();
          onStep(at - 1);
        } else if (event.key === "ArrowRight" && at < count - 1) {
          event.preventDefault();
          onStep(at + 1);
        } else {
          // Over the whole page, so the keys go round it rather than on
          // into the sheet and the map behind it.
          keepTabInside(event);
        }
      }}
      className="fixed inset-0 z-[60] flex flex-col bg-ink/90"
    >
      <div className="flex items-center justify-between px-5 pt-4">
        <p className="text-small font-semibold text-paper tabular-nums">
          {`${String(at + 1)} of ${String(count)}`}
        </p>
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid h-9 w-9 place-items-center rounded-pill bg-paper-raised/90 text-ink shadow-sm hover:bg-paper-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
        >
          <CloseIcon size={15} strokeWidth={2.75} />
        </button>
      </div>

      {/* The ground around the picture closes the viewer, the picture itself
          does not: a press that lands a little wide of it is a press to
          leave, and a press on it is a person looking closer. */}
      <div
        aria-busy={!shown && failed !== at}
        // A container, so the box inside can be sized from the room there is
        // on both sides at once.
        className="flex min-h-0 flex-1 items-center justify-center px-5 py-4 [container-type:size]"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <div
          className="relative max-h-full max-w-full overflow-hidden rounded-chip bg-paper/10"
          style={frame}
        >
          {/* The copy the sheet already has, standing in until the larger one
              lands. Taken down rather than faded out: the two are the same
              picture, and this product fades nothing. */}
          {standIn === null ? null : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={standIn} alt={described} className={fills} />
          )}
          {failed === at && standIn === null ? (
            <p
              role="alert"
              className="absolute inset-0 grid place-items-center px-6 text-center text-small text-paper"
            >
              This photo could not be loaded. Close it and try again later.
            </p>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={at}
            src={urlFor(at)}
            srcSet={srcSetFor(at)}
            sizes={sizesFor(photo)}
            alt={described}
            // Ahead of anything else the page is still fetching: this one is
            // the whole of what the viewer is for.
            fetchPriority="high"
            onLoad={() => {
              setLoaded(at);
            }}
            onError={() => {
              setFailed(at);
            }}
            className={`${fills} ${standIn === null && failed !== at ? "" : "hidden"}`}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-5 pb-5">
        <button
          type="button"
          disabled={at === 0}
          onClick={() => {
            onStep(at - 1);
          }}
          className={STEP}
        >
          Previous
        </button>
        {/* The terms ask for the credit beside the picture wherever it is
            drawn, and this is the biggest it is drawn. */}
        <p className="min-w-0 truncate text-micro text-paper/80">
          {photo.by === null ? null : (
            <>
              Photo by{" "}
              {photo.byUrl === null ? (
                photo.by
              ) : (
                <a href={photo.byUrl} target="_blank" rel="noopener noreferrer" className="underline">
                  {photo.by}
                </a>
              )}
            </>
          )}
        </p>
        <button
          type="button"
          disabled={at === count - 1}
          onClick={() => {
            onStep(at + 1);
          }}
          className={STEP}
        >
          Next
        </button>
      </div>
    </div>
  );
}
