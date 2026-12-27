---
name: plan2go
description: Warm cream paper, over-rounded shapes, a terracotta accent with sage as a second voice, and the times louder than anything else on the page.
omitted:
  - spacing
colors:
  paper: "#F5EAD8"
  paper-raised: "#F9F4ED"
  paper-sunken: "#EBDDC5"
  sheet: "#FFFAF1"
  ink: "#201E1D"
  ink-muted: "ink at 68 percent"
  ink-faint: "ink at 55 percent"
  rule: "ink at 13 percent"
  rule-strong: "ink at 28 percent"
  terracotta: "#C67139"
  terracotta-ramp:
    100: "#FFF2EB"
    200: "#FFE1D0"
    300: "#FFC6A5"
    400: "#F6A06B"
    600: "#B2622D"
    700: "#8C491A"
    800: "#643312"
    900: "#402310"
  sage: "#7A8A5E"
  sage-ramp:
    100: "#F0FAE1"
    200: "#E1EECC"
    400: "#AEBF92"
    600: "#728157"
    700: "#56633F"
    800: "#3D472B"
    900: "#272E1B"
  neutral-ramp:
    100: "#F9F4ED"
    200: "#EEE7DB"
    300: "#DCD3C4"
    400: "#C0B6A5"
    500: "#A19786"
    600: "#82796A"
    700: "#645C50"
    800: "#474238"
    900: "#2E2B25"
  city:
    1: "#C67139"
    2: "#6F7F53"
    3: "#D9A441"
    4: "#8C491A"
    5: "#4D5936"
    6: "#B5654A"
    1-light: "#E3A57A"
    2-light: "#A9B88D"
    3-light: "#ECC673"
    4-light: "#D49A6E"
    5-light: "#A9B88D"
    6-light: "#E2A590"
  denim-ramp:
    200: "#D9EAFF"
    700: "#405F87"
    800: "#2C4462"
  plum-ramp:
    200: "#F6E0F3"
    700: "#764E72"
    800: "#543652"
  lagoon-ramp:
    200: "#CEF0ED"
    700: "#196B67"
    800: "#0E4C49"
typography:
  headline:
    fontFamily: Baloo 2
    fontSize: 32px
    lineHeight: 1.25
    fontWeight: 600
  title:
    fontFamily: Baloo 2
    fontSize: 23px
    lineHeight: 1.25
    fontWeight: 600
  lead:
    fontFamily: Baloo 2
    fontSize: 20px
    lineHeight: 1.25
    fontWeight: 600
  anchor:
    fontFamily: Baloo 2
    fontSize: 18px
    lineHeight: 1.25
    fontWeight: 600
  place:
    fontFamily: Baloo 2
    fontSize: 16px
    lineHeight: 1.25
    fontWeight: 600
  time:
    fontFamily: Baloo 2
    fontSize: 14.5px
    lineHeight: 1.1
    fontWeight: 600
    fontVariantNumeric: tabular-nums
  body:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    lineHeight: 1.5
    fontWeight: 400
  small:
    fontFamily: Be Vietnam Pro
    fontSize: 13px
    lineHeight: 1.4
    fontWeight: 400
  meta:
    fontFamily: Be Vietnam Pro
    fontSize: 12px
    lineHeight: 1.45
    fontWeight: 400
  micro:
    fontFamily: Be Vietnam Pro
    fontSize: 11.5px
    lineHeight: 1.4
    fontWeight: 400
  label:
    fontFamily: Be Vietnam Pro
    fontSize: 10.5px
    lineHeight: 1
    fontWeight: 600
rounded:
  chip: 14px
  row: 18px
  panel: 20px
  card: 22px
  pill: 999px
shadows:
  sm: "0 1px 3px neutral-900 at 16 percent"
  md: "0 3px 10px neutral-900 at 16 percent"
  lg: "0 12px 32px neutral-900 at 22 percent"
components:
  stop-card:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  stop-number:
    backgroundColor: "{colors.terracotta}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
  leg-row:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    rounded: "{rounded.row}"
  day-tab-active:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.pill}"
  day-tab-inactive:
    backgroundColor: transparent
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.pill}"
  conflict-block:
    backgroundColor: "{colors.terracotta-ramp.200}"
    textColor: "{colors.terracotta-ramp.900}"
    rounded: "{rounded.chip}"
  stop-marker:
    backgroundColor: "{colors.terracotta}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
  endpoint-marker:
    backgroundColor: "{colors.sage-ramp.600}"
    textColor: "{colors.paper}"
    rounded: "11px 11px 11px 3.5px"
  map-control:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.pill}"
---

# plan2go design

## Overview

Warm cream paper, over-rounded shapes, a terracotta accent with sage as a second
voice, and the times louder than anything else on the page.

This file is the source of truth for `src/app/t/`, `src/features/`, and `src/ui/`, with
the parts in `docs/design/` that its sections link to. It overrides the
`design-taste-frontend` skill inside the app shell.

The token values above are mirrored in the `@theme` block of `src/app/globals.css`.
When one changes the other changes in the same commit.

## Colors

The map keeps no hues of its own. Driving is `terracotta-700`, walking `terracotta-600`,
and public transport `sage-700`: two steps of the accent and the second voice, all three
already in the ramps above.

It kept three of its own for a while, spread as far apart on the wheel as three colours
could be, on the argument that a route in the product's own colour reads as the route
the product is recommending. That argument does not survive the drawing. What a route is
is settled by its pattern and by the key beside it, and a map whose ground, markers and
lines all come from one family reads as one thing rather than as a chart laid over a
map. Driving and walking are deliberately close, because the pattern is what separates
them and a line of separated marks says "on foot" without being read; transport is the
one line that is not a shade of the accent, and is therefore the one told apart at a
glance. There was a fourth mode once, cycling, with a cobalt of its own; it went when
the mode did.

There are two accents and they are not interchangeable. Terracotta is the product: the
stop numbers, the active day, the primary action, the route lines, and anything the plan
wants to tell you about itself, which in this product means a conflict. Sage is the
second voice and it carries the ends of a day and today in the strip. Everything else is
paper and ink.

- **paper:** the page, the day's card on the planner, a leg, and an end of the day
  still to be chosen.
- **paper-raised:** stop cards, the trip's row, floating controls, inputs, the search
  panel, menus.
- **paper-sunken:** the planner's ground, wells, the map gutter, a hovered control.
- **sheet:** what a printed sheet is drawn on, a step lighter than paper-raised, so a
  page of it is warm without being a page of ink.
- **rule:** hairlines and card borders, drawn as ink at low opacity so one value works
  over all three surfaces.
- **rule-strong:** the border of a control under the pointer, and dashed outlines.
- **ink, ink-muted, ink-faint:** primary text, secondary text, and placeholders. An
  address is secondary text wherever it is drawn: faint ink, which reads at 3.7:1 on
  the cards and the ends' sage, is under the 4.5:1 that text at the meta step needs.
- **terracotta:** the accent. 100 and 200 are tinted fills, 200 being the conflict block
  and the error block, the base is the accent itself, 300 is the edge of an export choice
  that is on, 600 is hover, 700 is pressed and is the step to use for accent coloured
  text, 800 is a chosen chip or menu row and the words on the city pill in the search.
  100 inside a 2px edge of the base marks the one chosen: the way in use in a leg's
  panel, and on a desk the stop card the place sheet is open on.
  In a phone's day 100 is the block a stop's times stand on, the bold time in 800 and
  the words beside it in 700, and the card offering the next place, inside a dashed
  edge of 400, its block of times in 200 so it shows on the 100 around it.
- **sage:** the second accent. 100 and 200 mark today in the day strip, 600 is the marker
  for the ends of a day, 700 draws the public transport route line. 100 is also what an
  end of the day stands on: its row in a desk's day, inside an edge of 200 and going to
  200 under the pointer, its card in a phone's row of places on the map, and its card on
  the sheets. 100 inside a 2px edge of 600 is an end picked out: its card on a phone's
  map, and on a desk its row while the place sheet is open on it.
  In a phone's day an end is a pill of 200, its time in 800 and its name in
  900, and an end not there yet a pill dashed in 400 with its disc in 200.
  A leg is never on sage, so an end never reads as one more leg.
- **neutral:** the warm greys behind everything, used for the map's own geometry. On paper, 100 is the ground of the map and of an end of the trip not yet
  set, and 800 the words on the pill that counts the stops. In the export's column, 500
  is the words of a choice that is off and the .pdf after the file's name. A leg's pill
  is 200 inside an edge of 300 on a desk and on a phone alike, 300 inside 400 while
  pressed or open. In a phone's day 200 is also the disc of a leg that cannot be made,
  and 700 is a stop's address and note.
- **denim, plum, lagoon:** three cool hues beside the warm ramps, a slate blue, a plum
  and a teal, named for their colour since each has more than one use. On a phone's day
  and in the sheet that changes a leg there they are the three ways of travelling, the
  way's glyph in 700 on a disc of 200: denim a drive, plum public transport and lagoon
  a walk. Nothing else on the day is drawn in them, so a way is never taken for an
  end's sage, for the accent, or for a leg's ink on the map, which says which leg and
  not which way. The map, a phone's map view and a desk keep the legs' inks. In a
  phone's trip menu, plum, denim and lagoon are the discs of **Edit trip**, **Share
  trip** and **Add to Home Screen**, their glyphs in 800, beside **New trip** on sage and
  **Delete trip** on the accent, so
  the rows are told apart before their names are read. They are not an accent and not a
  status, and what each stands for is still said in words beside its glyph. Cut at
  OKLCH hue 255, 330 and 190 on the shared scale, at chroma 0.035 for 200, 0.075 for 700
  and 0.06 for 800. Not slate and teal, which are Tailwind's own names and would bring
  its other steps with them.
- **city:** six colours, one for each city a trip goes to, handed out in the order the
  trip reaches them and round again for a seventh: terracotta, sage, ochre, deep clay,
  deep sage and rose clay. They mark which days share a city and nothing else. A city
  keeps its colour for as long as any day is in it, so a dot never changes under the
  reader because another day moved, and a city no day is in gives its colour back for
  the next new one. Which city holds which is kept on the trip.

Every ramp is generated in OKLCH on one shared lightness scale, so the same step of any
ramp carries the same visual weight. Only the steps the product spends are declared, so
the ramps above have gaps in them; the scale is the authority, not the list. A step that
is needed later is computed from that scale and added back, never chosen by eye to sit
between the two steps that happen to survive around it. Terracotta 400 and sage 400 came
back this way, both at the scale's 0.78 lightness on their own ramp's hue, for the
dashed edges of the offers in a phone's day.

Prefer a ramp step to an ad hoc `color-mix()`.

Never `#FFFFFF`, never `#000000`, on any surface, border, or text.

No dark theme. The ground is warm paper, and paper does not invert. Do not add a
`prefers-color-scheme: dark` block.

No status hues. There is no red, no amber, no green. A conflict is carried by the
terracotta block plus the sentence naming it, with the real numbers in the sentence.
The city colours are not statuses: ochre on a dot says which city, never that anything
is wrong.

Contrast floor: `ink` on `paper` is the body pairing. The accent to ground pair is
tuned to 3:1, which is enough for icons, large type and interface chrome and not enough
for paragraphs, so accent coloured text at body size uses `terracotta-700`.

## Typography

Two families, no more, and both of them carry Vietnamese. Paper is the one exception:
the printed sheets set their display face in Fraunces, which carries Vietnamese too, and
nothing else does (see Print). Baloo 2 for display, falling
back to Be Vietnam Pro, system-ui, sans-serif. Be Vietnam Pro for body, falling back to
system-ui, -apple-system, "Segoe UI", sans-serif. Both are loaded with the latin,
latin-ext and vietnamese subsets named explicitly.

That is a requirement and not a preference. This product is read in cities whose place
names it cannot spell without it: a face carrying latin only drops out of the typeface
part way through "Nhà hát Lớn Hà Nội" and hands the rest to whatever the system has, and
the stacked marks Vietnamese depends on, a tone over a circumflex in ế or ộ, come back
undersized and out of position. A face considered for this product is checked for
vietnamese before it is checked for anything else.

Baloo 2 is variable from 400 to 800, where the display face before it had one weight
that was already heavy. Headings ask for 600, which is what 400 used to give. They still
never ask the browser to synthesise a weight the face does not have.

Nothing in the display face is set under 1.25 line height where a place name can reach
it. Two marks stacked above a letter need the room, and a line box tight enough for
English clips the upper one.

Display carries times, place names, durations and the day heading. Body carries
everything else.

Eleven steps and no others, the anchor the last added, for an end's name on a phone,
which at the place step read as too small beside the stops' names and at the lead step
as one of them. Every size in the planner is one of them, set with its own
line height and, where it is a pill, with `text-step/none` rather than a second leading
utility fighting the first. There is one exception, and it is only ever a field's: below
1024px every field, and what stands in a field such as the search's empty words and the
.pdf after a file's name, is 16px, because iOS zooms the whole page into any field set
smaller as it takes the cursor and leaves it zoomed. Lead is the heading of what opens over the page: the place
open in the sheet, and the question asked before a trip is deleted; and on a phone, a
stop's name on its card in the day.
Small is the tier the interface is mostly made of,
tab labels, menu rows, the words on a leg, which used to be a scatter of 13px and 13.5px
chosen one component at a time. A number that is not on the scale is a number that has
not been thought about, and the marketing page, which the scale does not govern, is the
one place such a number may appear. Every element that renders a time or a duration sets
`font-variant-numeric: tabular-nums` so numbers stack in a column.

- **headline:** the trip name, the one line about the whole trip, a step over every
  other heading.
- **title:** the heading of an empty day, the printed day, and a page that has nothing
  to show.
- **anchor:** an end of the day's name on a phone, a step under the stops' names in the
  column it shares with them, as an end is a step under the places the day is for.
- **place:** a place name, and the time against an anchor row; on a phone, when a stop is
  reached, on its card's block of times, and the offers on its pills.
- **time:** when a stop is arrived at and left, on its card.
- **body:** running text.
- **meta:** secondary text, addresses, the words in a leg row.
- **micro:** the second line of a search result, and the sentence in a conflict.
- **label:** the small heading above a value. Sentence case, 600, never uppercase. The one
  uppercase heading in the product is the day's number on a day tab, which is set at the
  micro step rather than this one, over the date the way a calendar heads a column.

There was an eleventh, tick, at 9.5px, for the date and the stop count under a day
tab's name. It went when the tab became the day's number over its date, which is set at
the micro and small steps, and nothing else ever spent it.

Body text is left aligned. Never centred, except a single line inside an empty state.

## Layout

On a desk, 1024px and up, two panes, the map on the left and the list on the right:
[Layout on a desk](docs/design/layout-desk.md). Below 1024px, a phone's timeline, one
view at a time with a bar of views at the foot of the window:
[Layout on a phone](docs/design/layout-phone.md).

## Elevation and depth

Three steps, all tuned to the cream ground rather than to a white one.

```
--shadow-sm   a floating control: the search field, the zoom pair, a map marker
--shadow-md   a panel that opens over the page: the search results, the calendar, and a
              stop card while a finger carries it
--shadow-lg   a layer over the whole viewport: the export, and on a phone the bar of
              views at the foot of the window and the sheet a leg opens
```

Everything that is not floating separates with `rule` or with a change of surface
between `paper`, `paper-raised`, and `paper-sunken`.

## Shapes

Over-round, and never sharp. `chip` for tinted inline blocks, `row` for the leg row and
the anchor rows, `panel` for a panel that opens over the page, `card` for a stop card,
and `pill` for every button, input, tab, and marker.

Round shapes need air to read as soft, so nothing is crowded and nothing is drawn with
hairline only geometry.

## Components

The rules each component's tokens in the front matter cannot express: the day's dotted
thread and its ends, a stop card's times, conflict and tools, moving a stop, the leaving
time, the slot for the next place, a leg, and the icons' weights:
[Components](docs/design/components.md).

## The editing link, kept

**Save your editing link**, the one thing laid over a trip the front page has just
opened: [Saving](docs/design/saving.md#the-editing-link-kept).

## Shown before it is saved

Every change on the screen as it is asked for and saved after, with the connection down
and when the trip changes somewhere else: [Saving](docs/design/saving.md#shown-before-it-is-saved).

## A place, opened

A stop's or an end's place opened in a sheet over the map, and the search on the map, its
city pill, quick searches and panels: [A place and the map](docs/design/place-and-map.md#a-place-opened).

## The map

The routes' lines and inks, their key, how a day is framed, and the map's own colours:
[A place and the map](docs/design/place-and-map.md#the-map).

## Motion

What animates and how, focus and the keys, and what is left under reduced motion:
[Motion](docs/design/motion.md).

## Print

The printed sheets, and the export that makes them, a dialog on a desk and a view of its
own on a phone: [Print](docs/design/print.md).

## Banned in this product

Skeleton shimmer. While travel times are resolving, show the last known value, or a
single line of text saying what is being worked out.

Toasts for anything already visible on screen.

An icon standing in for a word. An icon only control is allowed where its meaning is
conventional, which in this product means close, clear, and zoom, and it carries an
accessible name. Nothing this product actually knows about, a mode of travel, a day, a
conflict, is ever an icon alone.

Pure white or pure black, anywhere.

A third accent, or red, amber, and green used as status.

Decorative gradients, glassmorphism, backdrop blur, mesh backgrounds. The dotted thread
is a rule drawn as a gradient, which is the only gradient in the product. Two things
blur the page behind them, and nothing else does. A question asked before something
that cannot be taken back, deleting the trip, deleting a day or starting one over, dims
the page with `ink` at 30 percent and blurs it 3px: none of them can be left half
answered, and the ground going quiet is what says so. The starter page's steps for
setting plan2go up by hand dim it with `ink` at 22 percent and blur it 10px, since they
are read while another app is being set up, and the page behind is only where they
were opened from.

Shadows on anything that is not floating over something else, but for a stop's card in
a phone's day, which the phone's day design raises on `shadow-sm`.

Numbers that count up or animate into place. Times appear at their value.

Anything that only appears on hover, since half the users are on a phone.

Emoji used as interface iconography.

Full width hero imagery inside the app shell.

A modal for anything that could be edited in place.

Placeholder text standing in for a label. A field whose label would crowd the shape it
lives in, the search pill on the map, carries a visually hidden label and repeats it in
the placeholder.

Card grids of three equal boxes.

A third type family.
