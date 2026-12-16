import { ImageResponse } from "next/og";
import { SHARE_IMAGE_SIZE } from "@/app/t/[slug]/share-preview";
import {
  INK,
  INK_MUTED,
  MASCOT,
  MASCOT_HEIGHT,
  MASCOT_WIDTH,
  PAPER,
  SHARE_CARD_FONTS,
  WORDMARK,
} from "@/app/api/share-image/share-card";
import { HEADLINE, INTRO } from "./front-words";

/** The words of the picture, said to whoever cannot see it, with plain spaces. */
export const alt = `The plan2go mascot, a map pin with a backpack, waving beside the words ${HEADLINE.replaceAll(" ", " ")}`;

export const size = SHARE_IMAGE_SIZE;

export const contentType = "image/png";

/**
 * Where the mascot stands, and where the words start beside it: where the
 * front door's picture has always had them, a little further in than a
 * trip's, whose words need the room.
 */
const PAD_LEFT = 76;
const GUTTER = 61;

const PAD_RIGHT = 72;

/** What is left beside the mascot, given outright, since the drawing sizes a column by its longest line. */
const COLUMN_WIDTH = size.width - PAD_LEFT - MASCOT_WIDTH - GUTTER - PAD_RIGHT;

/** The wordmark, 1200 by 340, as large as the front door's picture has always drawn it. */
const WORDMARK_WIDTH = 268;
const WORDMARK_HEIGHT = 76;

/**
 * The picture a link to the front door unfolds into, drawn from the page's
 * own words when the site is built, so it says what the page says. Laid out
 * as a trip's picture is, which was laid out after this one: the mascot on
 * the left, and on the right the wordmark over the headline in the display
 * face, then the line under it in the body face, muted, as the page has them.
 */
export default function Image() {
  return new ImageResponse(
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
      <img src={MASCOT} width={MASCOT_WIDTH} height={MASCOT_HEIGHT} alt="" style={{ flexShrink: 0 }} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: COLUMN_WIDTH,
          marginLeft: GUTTER,
        }}
      >
        <img src={WORDMARK} width={WORDMARK_WIDTH} height={WORDMARK_HEIGHT} alt="" />
        <div
          style={{
            display: "block",
            marginTop: 25,
            fontFamily: "Baloo 2",
            fontWeight: 600,
            fontSize: 72,
            lineHeight: 1.08,
            letterSpacing: -0.7,
            color: INK,
          }}
        >
          {HEADLINE}
        </div>
        <div
          style={{
            display: "block",
            marginTop: 21,
            maxWidth: 540,
            fontFamily: "Be Vietnam Pro",
            fontWeight: 500,
            fontSize: 28,
            lineHeight: 1.5,
            color: INK_MUTED,
          }}
        >
          {INTRO}
        </div>
      </div>
    </div>,
    { ...size, fonts: SHARE_CARD_FONTS },
  );
}
