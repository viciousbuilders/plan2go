import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ImageResponse } from "next/og";
import { SHARE_IMAGE_SIZE } from "@/app/t/[slug]/share-preview";
import type { SharePreview } from "@/app/t/[slug]/share-preview";

/*
 * The faces, the mascot and the wordmark are the same in every picture, so
 * they are read once, when the route is first loaded. Each is named from the
 * project's root, which is where the server runs from and how the build knows
 * to carry the file to it along with the code.
 *
 * The faces are the product's own two, as TrueType, since the drawing cannot
 * read the WOFF2 files the browser is given. Baloo 2 whole, Devanagari and
 * all, so a trip named in Hindi is drawn in it as the planner draws it.
 */
const [displayFace, bodyFace, mascot, wordmark] = await Promise.all([
  readFile(join(process.cwd(), "src/app/api/share-image/baloo-2-semibold.ttf")),
  readFile(join(process.cwd(), "src/app/api/share-image/be-vietnam-pro-medium.ttf")),
  readFile(join(process.cwd(), "logo/logo.png"), "base64"),
  readFile(join(process.cwd(), "logo/text.png"), "base64"),
]);

type DrawingOptions = NonNullable<ConstructorParameters<typeof ImageResponse>[1]>;

export const SHARE_CARD_FONTS: DrawingOptions["fonts"] = [
  { name: "Baloo 2", data: Uint8Array.from(displayFace).buffer, weight: 600, style: "normal" },
  { name: "Be Vietnam Pro", data: Uint8Array.from(bodyFace).buffer, weight: 500, style: "normal" },
];

/** The mascot and the wordmark, as the drawing takes a picture, for the front door's picture too. */
export const MASCOT = `data:image/png;base64,${mascot}`;
export const WORDMARK = `data:image/png;base64,${wordmark}`;

/** DESIGN.md's paper, ink and ink-muted, which the front door's picture is drawn in too. */
export const PAPER = "#F5EAD8";
export const INK = "#201E1D";
export const INK_MUTED = "rgba(32, 30, 29, 0.68)";

/** The mascot's box, in proportion to the drawing, which is 795 by 896. */
export const MASCOT_WIDTH = 355;
export const MASCOT_HEIGHT = 400;

const PAD_LEFT = 64;
const PAD_RIGHT = 72;
const GUTTER = 56;

/**
 * What is left beside the mascot. Given outright, since the drawing sizes a
 * column by its longest line unless told otherwise, and a long name then ran
 * off the picture's edge rather than wrapping.
 */
const COLUMN_WIDTH = SHARE_IMAGE_SIZE.width - PAD_LEFT - MASCOT_WIDTH - GUTTER - PAD_RIGHT;

/**
 * A short name as large as the front door's own headline, and a longer one
 * smaller, so the longest a trip may be called, 80 characters, still fits in
 * the three lines the name is given.
 */
function headlineSize(headline: string): number {
  if (headline.length <= 18) {
    return 84;
  }
  if (headline.length <= 36) {
    return 68;
  }
  return headline.length <= 56 ? 56 : 48;
}

/**
 * The picture of a trip, laid out as the front door's is: the mascot on the
 * left, and on the right the wordmark over the trip's name, then how long it
 * is and where, then when. The name and the cities are place names, so they
 * are in the display face, at 1.25 line height for the marks Vietnamese
 * stacks; the dates are in the body face, muted, as the front door's
 * sentence is.
 */
export function ShareCard({ preview }: { readonly preview: SharePreview }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        height: "100%",
        paddingLeft: PAD_LEFT,
        paddingRight: PAD_RIGHT,
        backgroundColor: PAPER,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, where next/image cannot go */}
      <img src={MASCOT} width={MASCOT_WIDTH} height={MASCOT_HEIGHT} alt="" style={{ flexShrink: 0 }} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: COLUMN_WIDTH,
          marginLeft: GUTTER,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, where next/image cannot go */}
        <img src={WORDMARK} width={177} height={50} alt="" />
        <div
          style={{
            display: "block",
            marginTop: 24,
            fontFamily: "Baloo 2",
            fontWeight: 600,
            fontSize: headlineSize(preview.headline),
            lineHeight: 1.25,
            color: INK,
            lineClamp: 3,
          }}
        >
          {preview.headline}
        </div>
        {preview.what === null ? null : (
          <div
            style={{
              display: "block",
              marginTop: 12,
              fontFamily: "Baloo 2",
              fontWeight: 600,
              fontSize: 40,
              lineHeight: 1.25,
              color: INK,
              lineClamp: 2,
            }}
          >
            {preview.what}
          </div>
        )}
        {preview.when === null ? null : (
          <div
            style={{
              display: "flex",
              marginTop: 8,
              fontFamily: "Be Vietnam Pro",
              fontWeight: 500,
              fontSize: 34,
              lineHeight: 1.4,
              color: INK_MUTED,
            }}
          >
            {preview.when}
          </div>
        )}
      </div>
    </div>
  );
}
