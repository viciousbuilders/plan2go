---
name: plan2go
description: Warm cream paper, over-rounded shapes, a terracotta accent with sage as a second voice, and the times louder than anything else on the page.
omitted:
  - spacing
colors:
  paper: "#F5EAD8"
  paper-raised: "#F9F4ED"
  paper-sunken: "#EBDDC5"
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
    200: "#EEE7DB"
    300: "#DCD3C4"
    400: "#C0B6A5"
    500: "#A19786"
    600: "#82796A"
    700: "#645C50"
    900: "#2E2B25"
  city:
    1: "#C67139"
    2: "#6F7F53"
    3: "#D9A441"
    4: "#8C491A"
    5: "#4D5936"
    6: "#B5654A"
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

This file is the source of truth for `src/app/t/`, `src/features/`, and `src/ui/`. It
overrides the `design-taste-frontend` skill inside the app shell.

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
  phone's trip menu, plum and denim are the discs of **Edit trip** and **Share trip**,
  their glyphs in 800, beside **New trip** on sage and **Delete trip** on the accent, so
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

**Desktop, 1024px and up.** Two panes, map left and list right.

```
grid-template-columns: minmax(0, 1fr) clamp(520px, 40%, 660px);
```

The map fills its pane edge to edge, with no frame of its own. The list pane is a
column the height of the viewport: the trip name and the day tabs are fixed at the top,
and only the day itself scrolls, so what is being read is always named above it.

The list pane stands on sunken paper, and everything on it is laid on that ground 14px
in from the edge, 12px apart. The trip comes first, on a pill of raised paper under a
floating control's shadow: its name at the title step, its dates, and its menu, one row
about the whole trip. For someone who may edit, the dates are titled "Change the trip's
dates" under the pointer and the menu "Trip actions", neither while what it opens is
open. Under it the days, on one pill of paper 60px tall with 30px ends,
the way a phone app's tab bar is drawn: the strip of tabs and nothing else, held close:
seven in from every edge, so the pill reads as one control made of days. Each tab is a
pill 44px tall, the height a finger needs, eight in from the strip's edge so the two
curves run alongside each other, with two lines centred in it, **DAY 1** over **Sat 26**: the number uppercase at the
micro step, the date at the small step, both 600, four apart. Every tab is as wide as
the widest date needs, 82px, so the row reads as days rather than words, and they stand
four apart. The chosen day stands on a pill of raised paper edged in `rule` under a
floating control's shadow, the way the trip's own row above it is drawn, one for the
whole strip that slides along under the days to whichever is chosen. Being chosen
changes only what the day stands on: its words and its dot are the ones every day
has, `ink-muted`, and today in sage as before, on the pill or off it.
In front of the number, four off, a 7px dot in the colour of the day's city, so days
with the same dot are in the same city; the pill in the search is the key to them, and
the strip names no city. A dot is only ever drawn on paper, so it is always in its own
colour. A day with no city has no dot and keeps no gap for one. The city's name is read out with its date, and is not said under the pointer. For someone who may edit, the tab's title says what dragging the day does, "Drag onto another day to swap them", and nothing more; a reader's tab has no title.
Under the pointer a day that is not chosen takes `paper-sunken`, the step every control
on paper takes, with its words in `ink`, and today goes from sage 100 to 200. After the
last tab, eight off, the button that adds a day: a 32px dashed ring in `rule-strong`
with a 15px plus in `ink-muted`, still shorter than the tabs so it reads as an offer.
Under the pointer its dash takes the whole accent, its plus `terracotta-700`, over the
same `paper-sunken`. The focus ring is drawn outside every tab and the button, as it is
everywhere, and the strip keeps four pixels round them so no ring is clipped. While a
stop is carried, by the pointer or by a finger on its grip, every day but the open one
is offered as somewhere to let it go: a dashed edge 1.5px wide in `rule-strong`. On a
desk the dash is the day's own edge, drawn just inside it, so days side by side keep
the four pixels between them clear; drawn 2px out, as the focus ring is, the dashes of
neighbouring days ran into one another. A phone's cards keep it 2px out, where the
strip's room for a ring holds it. The day the stop is over takes the accent's dashed
edge at 2px over `paper-sunken`, on its own edge in the same way on a desk, as a card
does under a drop, and on a desk so does the day a pill in a stop's place sheet would send it to,
while the pointer is on that pill (see Layout). Letting go there puts the stop last on that day. The open day stays open and
the stop leaves it at once, as a stop let go in its own day takes its new place at once
(see Shown before it is saved).
A day itself is moved by dragging it onto another day, and the two change places: each
keeps everything on it, its stops, its two ends, when it leaves and its city, and takes
the other's number and date, and the days between them stay where they are. Day 2 in
Canberra and Day 4 in Sydney become Day 2 in Sydney and Day 4 in Canberra. With a mouse
a tab lifts once it has been dragged a few pixels, so a click still chooses it. It goes
wherever the pointer takes it, off the strip as well, down over the day or across the
map, drawn over the page so the strip does not cut it off: on the chosen day's raised
paper and `rule` edge under the small shadow, at half strength, as a stop card carried
by a pointer is, so the day it is over shows through it and can be read before it is
let go on. Its own place in the strip is left empty, and the chosen day's pill stays in
the place it left. Every other day is offered as when a stop is carried, the open one
too, and the day under the pointer takes the accent's dashed edge, only while the
pointer is over the strip: off it there is no day to swap with. Held near either end
of the strip, level with it, the strip scrolls on under it. Letting go over another day
swaps the two at once; letting go over its own place or anywhere off the strip, or
pressing Escape, puts it back. The open day stays open wherever it
went. The two are in their new places at once, each timed for its new date as far as
that can be known (see Shown before it is saved), and another day can be picked up
straight away.
A swap refused is said under the strip, where a day that could not be added is, and so is
a stop let go on a day that would not take it. A stop moved along its own day and refused
goes back, is brought into sight and says why on its own card. Neither is said at the end
of the day, which is as a rule under the foot of the window. A
reader moves nothing. When the day leaves
is set on the day itself. Then the day itself: stops on raised cards, legs between them as one line hung on the thread, and the ends of the
day on shorter rows of sage 100 inside an edge of sage 200, the colour the sheets give an
end, so an end never reads as one more leg, going to sage 200 under the pointer; on paper
and dashed where an end is not there yet.
The day's thread runs on to a dashed row from the stop card next to it, across 26px
rather than twelve, as it runs down a leg to an end that is there.
A day with no stops says so beside the line its stops will hang on, with no card under
it, since a card on the day is a stop. The line is 2px of `terracotta` at 55 percent in
4px dashes 2px apart, in the thread's own column, 13px nearer the edge than the ends'
marks, where the thread runs once there are stops, and runs from the row above to the
row below, the start of the day to its end, or on into the leg to the end when there is
one, as one line with it, 2px short of each as the thread is short of what it joins. It
stopped 18px short of both and stood between them tied to neither, and down the middle
of the marks it met the leg's line 13px to the side. The words are set left on the
stops' left edge, 30px under the row above and over the row below, the heading at the
title step, with **Find a place** under them. The next place is offered as the next number, drawn dashed under the disc at the foot of
the last stop card, where a place found in the search is added. Three surfaces, each a step up from the one it sits on, and
nothing drawn edge to edge.

Under the day, 16px under its last row and centred under it, someone who may edit has
the two things that act on the day as a whole: words with their glyphs and no edge of
their own, the quietest things on the day, at the small step in 600, 20px apart. The
list keeps 16px under them, so scrolled to its end the row stands as far over the
list's foot as under the day.
**Reset this day**, after a turning arrow, in `ink-muted` going to `ink` under the
pointer, is offered only on a day with something to reset: a stop, either end, or a
leaving time other than 09:00. **Delete this day**, after the bin, in `terracotta-700`
going to 900, is on every day. Both ask first, in the question Delete trip asks over the
page, saying exactly what goes and what moves, with the dates written out in full:
"Reset Day 2?", "The 3 stops on it, its start point and its end point come off, and it
leaves at 09:00 again. It stays in Sydney. This cannot be undone.", answered **Cancel**
or **Reset day**; and "Delete Day 2?", "Day 2, Wednesday 2 December, comes off the trip
with the 3 stops on it. Days 3 to 5 each move a day earlier, and the trip ends on Friday
4 December instead of Saturday 5 December. This cannot be undone.", answered **Cancel**
or **Delete day**. Resetting starts the day over as a new day starts: every stop off
with its stay and note, both ends off, leaving at 09:00, in the city it was in and at
its place in the trip. Deleting takes the day off with everything on it. The trip keeps
its first date and is a day shorter: every day after it moves up a day, onto the date
before, so deleting Day 1 moves every other day a day earlier. The day that takes its
place is opened, or the one before it when the last day went. A trip keeps at least one
day, so on its only day the question says so, "Day 1 is the trip's only day", and
offers a reset in its place when there is one to make, or only **Close**. Either is
done as the question is answered, and saved after (see Shown before it is saved). The
keys go on from the open day's tab in the strip, which says which day is open and what
is on it: the same day once it is started over, and once it is deleted the day that takes
its place, or the one before it when the last day went. Put away with nothing done, the
question hands them back to the word that asked it. A reader has neither.

**Mobile, below 1024px.** Design 1b of "PlanToGo iPhone", the timeline: one view at a
time, and a bar of views floating at the foot of the window to go between them. Drawn
to the design file in everything but its faces and its sizes: the layout, the colours,
the edges and the shadows are the file's, and every word is in this product's two
families at the step of the scale nearest the file's own.

The bar of views is a pill of `ink` under `shadow-lg`, centred 20px clear of the foot of
the window, holding three pills a finger's height, each a glyph and its word at the
small step in bold: **Plan**, **Map** and **Export**. The view on show stands on a pill
of `paper` with its words in `ink`; the others are `paper` at 75 percent on the ink. One
pill for the bar, slid along to the view chosen (see Motion), and the words it is under
in `ink` wherever it has got to, while the views slide under the bar, which stays put.
Each changes what the window shows, and Export is out of reach on a trip with nothing to
export. Nothing else floats over the page: the word that says a change is saved stands
in the window's bottom right corner, 12px over the bar and 20px in from the right, where
the day's cards end, and the pill saying the connection is down stands in the same place
(see Shown before it is saved).

Plan is the page itself, on `paper`, and scrolls in a box the window's height, as
Export does, rather than as a document: the window itself never scrolls, so a phone's
browser keeps its own bars still on every view instead of shrinking them on one and
letting the day slide under them. Nothing on it is stuck to the top of the window. It keeps 20px at either side, is no wider than 640px on a
tablet held upright, and keeps room at its foot for the bar, so scrolled to its end its
last line stands 16px clear of it.

At its head the trip's name at the headline step, in plain words for someone who may
edit as for a reader, and under it its dates as the desk writes them and how many days
they come to, "· 5 days", at the small step in `ink-muted`. Nothing on the row sets
either. At the right of the name, for someone who may edit, the trip's menu, a round
button 44px across on `paper-raised` inside a 1.5px hairline. A reader has none, and
exports from the bar.

The menu comes up from the foot of the window as a sheet (see Motion), drawn as a leg's sheet is:
over the page dimmed with `ink` at 35 percent, raised paper rounded 30px at the top
under `shadow-lg`, with a handle, and under the handle, with nothing heading them, a
card for each thing that can be done to the
trip, 8px apart: on `sheet` inside a 2px `rule` edge, rounded at the `panel` radius, its
glyph on a 38px disc of a colour of its own, and its name in bold at the body step over
what it does at the meta step in `ink-muted`. **Edit trip**, "Name, start date and
duration", on plum 200 with its glyph in plum 800; **Share trip**, "View-only and edit
links", on denim 200 and 800; **New trip**, "Start planning another trip", on sage 200
and 800; and **Delete trip**, "Remove this trip and all its days", its disc in
terracotta 200 and its name in `terracotta-800`. The last card stands 24px over the
sheet's foot, as every sheet up from a phone's foot ends, the leg's, the calendar's and
this one's, or clear of the phone's own edge there where that is more. Export is not one of them, since it is a view in
the bar. Edit trip and Share trip turn the sheet into their page, under the page's name
and an arrow back to the cards: "Plan your trip" and "Share this trip". Share this trip,
on a phone's sheet as in a desk's menu, gives each link a sunken pill, the read only
one first, the link in `ink-muted` and at the pill's end a 32px round button that
copies it, drawn as the starter page's copy boxes draw theirs: a pair of sheets in
`terracotta-700` on `terracotta-100` under the pointer, and a tick in sage 800 for two
seconds once it has copied, titled "Copy" and "Copied". Delete trip
asks its question over the sheet, as it does on a desk. Escape or a press on the dimmed
page puts the sheet away, and Escape on a page goes back to the cards.

Edit trip's page is drawn as design 1b draws the start of a trip less its main city.
"Trip name" in bold at the small
step over the name's field, 50px tall on `paper-raised` inside a 1.5px `rule` edge, at
16px. Then "Dates" in bold at the small step, and on the same row the month, "October
2026", in bold at the body step between the two arrows that step it, each 40px across
(see Motion).
Under that row, centred and on the page rather than on the month's card, the line a
desk's calendar has over its months, saying which press comes next, "Choose the first
day" or, once it is pressed, "Now choose the last day", at the body step in 500
`ink-muted`. Under it the month on `paper-raised` inside a 1.5px `rule` edge, the name's
field's, since the sheet under it is `paper-raised` too, rounded at the `card` radius, a
week to a row, Monday first: the weekdays at the micro step in 600 `ink-faint`, and every day in
bold at the body step on a disc 40px across in a cell 42px tall. The trip's two ends
are filled in `terracotta-800` with their day in `paper`, and the days from one to the
other stand on a band of `terracotta-100`, rounded off where it stops. The first press
on a day begins the trip there and the second ends it; a press before the first day,
or once both are set, begins again. Under the month, what has been drawn at the body
step in 600 `ink-muted`, the dates and how many days they come to, or "Now pick your
last day", over **Save trip** on the accent's solid pill across the sheet. Nothing is
written until Save trip is pressed, and it is not offered until both ends are drawn
and the name or the dates differ from the trip's, standing at 45 percent until then, so
a sheet opened and left as it was says there is nothing to save. Dates that come to fewer days than the trip has are said for what they cost before it
is pressed, in a notice over it: "Saving takes Days 5 to 7 off the trip, and the 9 stops
on them". A day is kept by its place in the trip rather than its date, so a shorter
trip loses its last days. A desk's calendar says the same over its Save dates, which
it offers only once the dates differ from the trip's, and dates saved there put the
calendar away, as saving puts this sheet away.
Saving puts the sheet away; going back to the cards, or putting the sheet away, leaves
the trip as it was. Enter saves as Save trip does, in the name's field, whose key a
phone's keyboard calls done, and on the day just pressed to end the dates, where a
second press would begin the trip over from it; on any other day Enter presses the day,
as Space does, and a pressed day keeps the focus in every browser so the keys go on
from it. With nothing changed Enter puts the sheet away, there being nothing to write.
A desk's calendar takes Enter the same way on the day just pressed to end the dates:
it saves them as Save dates does, or with nothing changed puts the calendar away. The
starter page's calendar, which saves nothing, is put away by it with the dates kept. A
new name and new dates are on the trip as Save trip is pressed, and the sheet goes at
once, a refusal being said in the corner, "The trip's name was not changed" or "The
trip's dates were not changed"; an empty name is refused under the field, "Give the trip
a name.", and the sheet stays. Dates that take a day with stops on it off the trip, which
the notice over Save trip has said, go at once the same way, and so do a desk's from Save
dates. The dates keep to the same rules as a desk's calendar: any day may
be chosen first, and a trip runs to 365 days at most, so while the last day is being
chosen the days past that are in `ink-faint` and not offered.

Under them the strip of days runs out to the window's edges, scrolling the days under
them, 20px in at either end, so the first day stands under the trip's name. A day is a
card at least 80px wide, 6px from the next and all as tall as the tallest, on
`paper-raised` inside a 1.5px `rule` edge, rounded at the `panel` radius, its words
centred in it: "DAY 1" at the micro step in 600 capitals, its date, "Sat 10", at the
body step in bold, and its city at the micro step, the number and the city a little
faded. No dot leads the number, neither the city's nor one for whether anything is
planned on the day. The chosen day's card is filled in `terracotta-800` with its words
in `paper`, the way a chosen chip is
anywhere in the product; today, when it is not chosen, is in sage 100 inside a sage 200
edge with its words in sage 800. The chosen fill is one card for the strip, laid over
the chosen day and slid to the day chosen as a desk's pill is (see Motion), and the
day under the strip slides across with it. After the last day, centred on the
cards and as far from them as they are from each other, the button that adds a day, a
44px dashed ring.

A day is moved as on a desk, onto another day, and the two change places. A finger holds
it first, about half a second, until it lifts: a finger that moves at once is scrolling
the strip, and the strip scrolls as before. Lifted, the card keeps its own colours under
the small shadow, at half strength as on a desk, and goes wherever the finger takes it,
off the strip as well, drawn over the page, its own place in the strip kept by its card
in its own colours with nothing on it, the empty card a desk's chosen pill is, so the
strip keeps the shape of the place rather than a gap, the strip and the page under it
held still; every other card is offered with the dashed
edge, and the one under the finger takes the accent's, only while the finger is over
the strip. Near either end of the window, level with the strip, the strip scrolls on
under it. Let go anywhere off the strip, the card goes back.
A press held and let go without moving chooses nothing and moves nothing. The open day
stays open wherever it went, timed for its new date at once, as on a desk.

Then the day, 16px under the cards, with nothing between them to say what the day comes
to, as the phone's day design draws it: one column the window's width, with no column
of times and no numbers on the stops. A dotted thread runs down its left behind
everything, its middle 24px in, from the first thing's middle to the last's. Every card
and pill on it is opaque, so the thread shows only in the room between them and through
the legs, whose discs stand on it as an offered end's disc does. Two things that are not legs
stand 12px apart; a leg brings its own room above and below.

Its type is one system, each role set one way wherever it stands. The display face, in
600, is for places' names only, a stop's at the lead step and an end's a step under it
at the anchor step, in the column they share; everything else is in the body face. Every time a place is
reached, left from or passed is bold at the place step, in the 800 of what it stands on,
with "to" and "from" before a second time in 600 at the meta step in that colour's 700.
An address and a note are at the small step in neutral 700; a leg's words are 600 at
the body step in the same; and every offer, **Add a place**, **Add start point**, **Add
end point**, is bold at the place step. The times stand in one column, 74px wide and
10px in on every line that has one, and the names start 14px after it, so times stand
under times and names under names, ends and stops alike.

- An end of the day: a pill of sage 200 with no glyph on it, 48px tall and rounded to
  half that, so a name long enough for two lines makes a card with the same round ends.
  At its left when the day passes it, in sage 800, centred in the column of times; then,
  where a stop's name starts, the place's name in sage 900, and under it its address
  at the small step in sage 800, 4px down, as a stop's address is under its name. What
  the day does there, "Leave", "Finish at", "Back at", is read out before the name
  rather than drawn. The whole pill is one button that opens the place, where the end
  is changed for another or taken off the day; under a pointer an edge of sage 600 at
  55 percent comes round it. The start's time is when the day leaves, which for someone
  who may edit is the control that sets it, in the same column: the time and a chevron
  after it with no edge round them, both in sage 800 as the end's time is, 4px in and
  3px apart in a transparent edge so the time stands where a read time does, lifting to
  sage 100 under a pointer and while its picker is open. The picker is in sage too, so
  it reads as the start's own: the chosen hour and minute in sage 800 with their digits
  in `paper`, as a chosen chip is in the accent's 800, and a row under the pointer in
  sage 100. On a stop's terracotta block, with no start, the same control is in
  terracotta 800 as the stops' times are, lifting to terracotta 200, and its picker
  keeps the accent's colours.
- Without an end, someone who may edit is offered one on the same pill drawn dashed in
  1.5px of sage 400 on `paper`: the end's disc in sage 200 with its glyph in
  sage 700, **Add start point** or **Add end point** in sage 800, and a 16px plus in sage
  600 at its right end. It goes to the search on the map,
  as **Add a place** does. Under a pointer the dash takes sage 600 and the paper lifts to
  `paper-raised`.
- A leg: a line rather than a box, 56px tall, drawn as a desk's leg is: the way's glyph
  in its colour's 700 on a 26px disc of its 200 standing on the thread, then the way's
  name with a chevron after it on a 32px pill of `neutral-200` inside an edge of
  `neutral-300`, the name at the small step in 600, then how long it takes and how far,
  "14 min · 1.2 km", at the body step in `ink-muted`. The pill is the one thing on the
  line that does anything: it brings up the leg's sheet and goes a step darker while
  pressed and while its sheet is up, and the disc, the time and the room round them do
  nothing. Where the line has no room for them, the time and distance go
  under the pill, and the disc stays level with the pill. A leg that cannot be made says
  so at the small step in `ink-muted`, with no glyph, on a disc of neutral 200, and
  **Change** on the pill after it for someone who may edit. A reader gets the pill too,
  since it opens the sheet for them as well, and on a leg that cannot be made the words
  alone, as on a desk. The leg's Google Maps link is in the sheet.
- A stop: a card of `paper-raised` at the `row` radius under `shadow-sm`, the column's
  width. At its left, on a block of terracotta 100 at the `chip` radius filling the
  column of times and as tall as the card less its padding, when it is reached in
  terracotta 800 over when it is left, "to 10:14", in terracotta 700; then its name over
  its address; a conflict under them in its block, and the traveller's note under that,
  behind its glyph, set as the address is. The whole card is one button, which opens the
  place, where how long is spent there is set and the stop is moved or taken off; under a
  pointer it sinks to `paper-sunken`. With no start, for someone who may edit, the first
  stop's arrival is the pill that sets when the day leaves, in the block in place of the
  time, the block keeping 2px either side of it.
- After the last stop, 16px under it, for someone who may edit, the next place, laid out
  as a stop's card is, so it reads as the slot the next stop would take: the card's
  shape and padding, terracotta 100 inside a 1.5px dashed edge of terracotta 400, flat
  where a stop's card is raised, the border outside the padding so the block and the
  words stand on the stops' own edges. At its left a stop's block of times, in
  terracotta 200 so it shows on the 100 around it, "from" in terracotta 700 over when the
  last stop is left in terracotta 800, which is when the way to the next place would
  begin, as the foot of a desk's last card says it; then, where a stop's name stands,
  **Add a place** in terracotta 700, and a 16px plus in the same at the card's right end. Under a
  pointer the dash takes the whole accent. An end not there yet stands 10px under it.

A day with nothing planned says so between its ends as a desk's does, with no card: the
day's thread, from one end to the other, is the line a desk's empty day waits with,
dashed closer in the accent at 55 percent, and beside it, 52px in, on the edge an end's
offer starts its words on, "Nothing planned for Wed, 2 Dec yet" in the display face at
the title step in `ink`, "Search for a place, have a look at it, and add it to the
day." at the body step in `ink-muted` 6px under it, and for someone who may edit, 14px
under that, **Find a place**, the accent's solid 40px pill with a 14px magnifier, which
goes to the search. The words stand 30px from the ends above and below, as on a desk.

Under the day, 16px under its last row and centred under it, the same **Reset this
day** and **Delete this day** as a desk has, asking the same questions in a sheet up
from the foot of the window, under a handle, as every other sheet there is. Each answers a finger over 44px but is laid out only as
tall as its words, so the row stands 16px under the day and, at the end of the page,
16px over the bar.

A leg's pill pressed brings up a sheet from the foot of the window (see Motion), over the page dimmed with
`ink` at 35 percent: raised paper rounded 30px at the top under `shadow-lg`, with a
handle, "From Sydney Opera House to Taronga Zoo Sydney" at the lead step, the names
in its weight and "From" and "to" regular, breaking before "to" when it needs two
lines, and a row for every way of covering the leg, its glyph on a 38px disc in the way's
colour, as on the thread, its
name in bold over how far it goes, and how long it takes in the display face at the lead
step at the row's end. The way in use is `terracotta-100` inside a 2px edge of the
accent, the rest `sheet` inside `rule`. Choosing one puts it on the day, with the times it
moves, and lets the sheet go at once, since the day under the sheet cannot be seen to
change while it is up. Turned away, it says so under the leg's line, on the edge of its
pill, or in the sheet if that is up again by then. The leg's live times in Google Maps, and the
sentence saying a time is a guess, are in the sheet: **Live times in Google Maps** at
the small step in 600 `terracotta-700` with the 13px arrow going up and out a desk's
link has, 4px after the words, which stand 12px under the last way and 24px over the
sheet's foot, or the phone's own edge where that is more, the link reaching 8px over
and under them for a finger. A reader gets the sheet too, with
the ways to compare and none to choose. Escape or a press on the dimmed page puts it
away.

A stop pressed opens its place, the whole window (see A place, opened), and on a phone a
stop is changed there rather than on the day: under the place's name, its hours, "Day 1
· arrive 09:13, leave 10:28"; the note; "Stay for" with a minus and a plus a quarter of
an hour at a time on a 44px disc of `neutral-200` either side of the stay, on a card of
`sheet`; "Move within this day" in bold at the body step over two pills that move the
stop one place earlier or later in the day; and
"Move to another day" in bold at the body step over the other days as pills of the
same kind, as wide as their words and in the words the map's chips use, "Day 2 · Sun 8",
running to the sheet's edges and scrolling sideways on a long trip, any of which takes
the stop to the end of that day. On a desk both are done by dragging its card, along
the day or onto a day in the strip, and in its sheet as well: the same two headings
over the same pills, under the place's name and over **Remove from Day 1**, for
someone who would rather press than drag, while its times, stay and note stay on its
card and are not drawn in the sheet. On a desk the pills are 40px tall, as
**Remove from Day 1** is, so every pill in the sheet is one height; on a phone they
keep a finger's 44. Each pill is a 1.5px edge of `rule` with no fill of its own. On a
desk, under the pointer, it takes the accent: its edge `terracotta`, as a pill's edge
does under the pointer everywhere else, its ground `terracotta-100` and its words and
glyph `terracotta-700`, so the day or the way a press would send the stop is plain
before it is pressed; the `neutral-200` it took before was a step off the sheet's
paper and read as nothing happening. A pill that cannot be pressed, the first stop's
**Move earlier** or the last's **Move later**, takes nothing. A move is made as it is
pressed and the pills stay ready, so three presses take a stop three places. On a phone, with no
pointer to hover with, it keeps `neutral-200`. On a desk the planner beside the sheet
shows where a pill would send the stop while the pointer is on it, drawn as a drag
there would be, since pressing does what letting the stop go there would: a day's pill
rings that day in the strip as the day a carried stop is over, with the accent's
dashed edge at 2px over the ground the day takes under the pointer, the chosen day
keeping its raised pill inside the ring; and **Move earlier** or **Move later** rings
the card whose place the stop would take, as a card under a drop, when the stop is on
the day being shown. A day past the strip's edge is brought into it, and a quarter of a
second after the pointer has left the pills the strip goes back to where it was, so
pointing leaves nothing behind and going along the row does not throw the strip back
and forth. A press takes the mark away with it. On a phone both can be done on the day as well,
as a day is carried in the strip: a stop's card held as long as a day is held, 450ms,
lifts, and a picture of it goes wherever the finger takes it, across as well as up and
down, drawn over the page on `shadow-md` at half strength, as a carried day is, and at
a quarter over the strip, since it is as wide as the strip and its words crossed the
days' at half. Its own place keeps its card, raised paper under its shadow with
nothing on it, the empty card a carried day leaves in the strip. Every other stop's
card and every other day in the strip is offered, dashed in `rule-strong` 2px out, and
the one under the finger is dashed in `terracotta`, the card's ground going to
`paper-sunken`. Between two cards, where a leg is, it stays on the card it was last
over, and above the first or below the last it is that card. Let go on another card,
the stop takes its place, the cards between closing up, as on a desk; let go on a day,
it goes to the end of it, as **Move to another day** takes it. Either is shown at once,
with the times it moves still to come, and the next stop can be picked up straight
after it; let go over
its own place, or over the strip but not a day, it goes back. Held near the top or foot
of the window the page runs on under it, so a strip scrolled out of sight comes back,
and near either end of the strip, level with it, the strip runs on. A finger that moves
before the hold is up is scrolling, and a quick press still opens the place. A reader
has nothing to hold, and a trip of one day offers no days. The sheet stays on the
stop, which then says the day it is on. Each press of the stepper is on the day at
once, the time the stop is left in the line above it included, and they are written once
the presses stop, so an hour more is one write rather than four. An end of the day pressed opens its place too, and is changed there. Under
its name, **Change start point** or **Change end point**, a pencil and the words on one
of the stop's outlined pills, as wide as the sheet and 40px tall, goes to the search on
the map to find that end, and the place chosen there takes this one's place without it
being taken off first. Under that, **Remove start point** or **Remove end point** takes
it off, where a stop's sheet has **Remove from Day 1**. A desk's sheet for an end has
**Remove start point** or **Remove end point** too, under the place's name, the same
40px pill in the accent with the cross, as a stop's sheet has **Remove from Day 1**,
though the end's row on the day takes it off as well. It has no **Change** pill: the
row's pencil changes an end on a desk, in a search under the row.

The search is on the map, as design 1b of "PlanToGo iPhone app" draws it, and **Add a
place** slides there (see Motion) with the cursor in the field and the keyboard up, as
**Add start point** and **Add end point** do to find an end. A phone has no search of an end's own:
sent from a card offering one, the search finds that end rather than the next stop. It
says so after the heading, in place of the day it adds to, "Popular in Sydney · where
Day 1 starts"; a row's plus is titled "Start Day 1 here" and read out "Start Day 1 at
The Old Clare Hotel", and makes the place that end as it is pressed, the field emptying
and the search put away, since a day has one of each; and the sheet of a place chosen
from it offers **Start Day 1 here** rather than **Add to Day 1**, and goes as it is
pressed, as it does for a stop. A place already on
the trip is offered all the same, with a plus rather than a tick, since the hotel one
day ends at is the one the next starts from. Put away with nothing chosen, by its cross
or a press outside it, or left for **Add a place**, another day or another view, the
search goes back to finding the next stop. Setting an end is said to a screen reader,
"Day 1 now starts at The Old Clare Hotel".

Map is the map over the whole window, with nothing of Google's drawn on it and none of
ours but its rows. At the top, for someone who may edit, the search bar, the desk's own:
the city pill, without the dot that on a desk is the key to the days' dots, since a
phone's days carry none, the field and its turning words, 12px down and 14px in at
either side, keeping the lift it has over a desk's map since here too it floats over
one. Under it, 8px clear, the quick searches stand on the map whether or not the search
is in use. A press on the field, or on a quick search, opens the search, and it opens as
on a desk: the list hangs under the quick searches over the map, the bar's width, headed
"Popular in Sydney · adding to Day 1", since it opens over the days rather than beside
them. It stands over everything on the map, the day's rows at the foot included, which
stay where they are under it and still scroll sideways under a finger while it is open,
which leaves it open. It comes down as far as 19px over the bar of views; in a window under
500px tall, a phone on its side, to 8px from the window's foot and over that bar, since
what is left above the bar there would not hold a notice and a row. Nothing is dimmed, and nothing is laid over the map: a press
anywhere outside the search, the map or the rows at its foot, closes the search, and a
finger that drags the map moves it in the same movement, as a map's own search lets
it; a tap there does nothing else. The cross at the bar's end, there for as long as the search is open or anything is typed, closes
it and empties the field. A row is a finger's, with a desk's own marks: the bare pin in
the accent at its front, the name at the body step over the address at the meta step,
and the bare plus at its end, sage's tick once the place is on the day, answering a
finger over 36px though drawn no larger than a desk's. Choosing a row opens the place, as
anywhere, and adding it leaves the list open for the next. The keyboard's own key says
"search" and opens the row picked out, as Enter does.

Along the foot, 12px over the bar of views, the day's rows. First a chip for every day,
"Day 1 · Sat 10", a pill at the small step in bold on `paper-raised` under `shadow-sm`,
the open day filled in `terracotta-800`, so the map goes from day to day without the
list. Under the days, 8px clear, the day in order: a card for where it starts, one for
every stop and one for where it ends, the ends when the day has them, each 250px wide
rounded at the `card` radius under `shadow-md`, a stop's on `paper-raised` and an end's
on sage 100, as an end is in the day's own view. A stop's card has its
number on the disc the map marks it with, its name in the display face, and when it is
reached and left. An end's has the end's mark where the number is, the sage square with
one corner cut and its glyph, as large as the disc; the place's name; and what the day
does there with the time, the words the day's own view says, "Leave at 09:00", "Finish
at 17:40", or "Back at 17:40" where it ends where it started. Another day chosen, here
or on Plan, its cards start from their beginning, its start or its first stop, wherever
the row was left on the day before, and a day slid to comes in already there.
Two cards stand 60px apart, and the leg that joins them is drawn between them, card
edge to card edge, as the map draws it: its pattern in its own ink over a casing of
`paper`, as thin as a desk's key draws its samples, and at its middle the glyph its row
on Plan carries, 15px in the same ink, on a 28px bead of `paper-raised` ringed 2px in it
under `shadow-sm`. So the row is the key to the lines over it, a dotted line on the map
being the walk drawn with the same dots in the same colour down here, and the lines
themselves carry nothing. A day with no stop says "No stops on this day yet" between
its ends, on a card with a card's edge and room, on `paper-raised`: across the whole
row when nothing stands beside it, and between a day's ends over what they leave of it,
a card's width at least. Its words are at the body step in 600 on one line, centred
down the height of a card's two lines, so the row stands at one height on every day and
the days over it never move as the day changes, and it draws no leg across them.
A card pressed picks its place out, its edge taking the accent for a stop and sage for
an end, the colour of the ring its marker takes, and its marker drawn large; pressed
again it opens the place. A marker pressed picks its card out the same way, an end's as
a stop's, rather than opening the place as it does on a desk. A leg's bead pressed picks
the leg out the same way: the bead fills with its ink, with the glyph in `paper`, inside a
5px ring of the ink at 22 percent, as a picked marker takes a ring, and the leg's line on
the map is drawn heavier inside its halo, as a leg under the pointer is on a desk. There
is nothing to open from it, so pressed again it lets the leg go. All the room between
the two cards, 60px by 44px, answers a finger. A press on the map, anywhere but a
marker, lets go of whatever is picked out, the card's edge and the marker or the line
going back to how they stand; held for the moment a second press could follow it, so
a double press zooms and lets nothing go, and a drag moves the map and lets nothing
go either. Whatever is picked out, by its card, its bead or its marker, the map goes to:
a place it slides over to until it stands in the middle of what the search and the rows
leave of the map, at zoom 14 at least, or closer if the reader had come closer, as a
desk's map does for the place its sheet is open on; a leg it frames, its whole road, in
the same part of the map. Left where it was, a marker drawn large or a line drawn heavier
on a day framed whole was too small to see the streets round it. A leg let go by its
bead frames the day again; let go by a press on the map, the map stays as the reader
had it. A press on a marker is the marker's, told by where the press began, and never
the map's as well. The day is framed in what
the rows leave of the window. One finger moves the map and two zoom it, and there is no
zoom pair and no route key under the map: the row of places is its key.

Everything on a phone is pressed with a finger: what is drawn smaller than 40px answers a
finger over the room around it and is drawn no larger, and nothing that answers a finger
reaches into what another answers. A field is 16px on a phone, whatever step it is set
at on a desk, because under that iOS zooms the whole page into a field as it takes the
cursor and leaves it zoomed (see Typography). Edit trip's page is in the menu's sheet,
which scrolls inside itself once it is taller than most of the window, as it is on a
small phone or one held on its side.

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

Token values for each component are in the front matter. The rules the token schema
cannot express are here.

The day runs down a dotted thread on the left, drawn as a repeating gradient rather
than a dotted border, which rounds its dots off at this width. On a desk it runs down
the legs between the cards, and from a card to the dashed row offering an end of the
day that is not there yet, in the column the legs keep it in, three of its dots whole
and 2px clear of either, as a leg's are; and it stops at their edges: a stop card's
numbered terracotta disc stands on its own, with nothing drawn under it. On a phone it runs the length of the day behind
its cards and pills, 24px in, through the legs' discs and an offered end's, as Layout says. A leg hangs on the thread with no card of its own, because it is what happens
between two stops rather than a thing in itself.

The start and end of a day are a different shape from a stop, not merely a different
colour: a sage square with one corner cut, against the terracotta discs. A day may
start and end in the same place, in which case there is one marker rather than two on
top of each other. Each says when the place it stands at is open, in the same words and
the same clock a stop card uses: a hotel that locks its doors at eleven is as much use
to know about as a museum that shuts at five.

An end's row is laid on a stop card's grid to the pixel: the name and address on the
stops' left edge, in words rather than as a button, and at the top right the time, on
the stops' right edge so the day's times stand in one column, with the tools under it.
The tools are a card's, in sight rather than behind a menu: the glyph that opens the
place, which a reader gets too, and for someone who may edit a pencil that changes the
end and the cross that takes it off, each named for what it does and drawn at 55
percent until the pointer is over the row, or over the tools themselves, as a card's
are. Under the pointer, here or on the map, the row goes to sage 200 inside a ring of
sage 600 at 55 percent; not while the pointer is on one of its controls, the start's
time and the picker it opens, or a tool, which answers the pointer on its own while the
row stays as it was, as a card does. The end's marker on the map stays lit under all of
them. While the place sheet is open on the end, the row it was opened from keeps its
sage 100 inside a 2px edge of sage 600, as a phone's map marks an end picked out, and
holds it under the pointer. A day that starts and ends at one place has two rows for
it, and only the one the sheet was opened from is marked, since the sheet offers to
take that end off.

A stop says when it is arrived at and when it is left, the pair at the top right with an
arrow between them. The second is the first plus the stay set underneath, which is
arithmetic a person should not have to do to find out when they are done somewhere.

A conflict is a terracotta block carrying the sentence that names it, with a warning
triangle beside the words. The accent rather than the second voice: sage is what the ends
of a day are drawn in, and a conflict wearing it shared a colour with the thing it was
often about. The triangle for the same reason the clock is gone, which is that a clock
said only that this concerned the time, and every line on a stop card does. The tint
alone is never the signal.

A stop card carries its own controls and, on the last card of the day, one other,
described below. The two that act on the whole
stop, opening its place and taking it off the day, sit under the two times at the top
right, because they are about the row rather than about anything inside it. They sit just
under the times however many lines the name and the address run to, in one column on
the right with the times, the column the ends of a day keep too; the name and the
address stand in their own column beside it, so a long name no longer pushes the tools
down away from the times. Under the pointer, here or on the map, the card sinks to
`paper-sunken` inside an edge of `terracotta` at 55 percent; not while the pointer is on
one of its controls, a tool, a pill, the note, the next place's slot or the picker a
pill opens, which answers the pointer on its own while the card stays as it was. The
stop's marker on the map stays lit under all of them but the slot, which is about the
stop after this one. Pointed at on the map, or by a pill in the place sheet, a card past
the edge of the list is brought into sight, by the least the list can move; pointed at
in the list it never moves, nor does a leg or an end of the day, however much of it is
cut off at the list's edge, since a row brought in under the pointer slid its buttons
out from under it before a press could land. While the place sheet is open on the stop the card is
`terracotta-100` inside a 2px edge of `terracotta`, the way a leg's panel marks the way
in use, so the card the sheet is about is found at a glance from the sheet. It holds
those colours under the pointer, here or on the map, since being open says more than
being pointed at; only a drop on it, while it is under one, draws it as any card under
a drop is drawn. The
second pixel of the edge is a ring inside the first, so nothing on the card moves. The
tools are drawn at 55 percent until the pointer is over the
card, or over the tools themselves, and never hidden, since half the people using this
have no pointer to hover with. Each tool is a 24px target on a desk, the least a
pointer's target may be, and 40px on a phone, its glyph the same size in either; the
row they stand in gives back the two pixels the 24 adds, so every glyph is drawn where
it was at 22. How long the stop lasts is a pill with an hourglass on it,
titled "Time at this place" under the pointer, that opens two columns, hours and minutes, the same columns the day's leaving time
opens, and writes when it closes; the opening hours sit beside it in words after a
clock, and the note is either a field or the one line offering to start one. An
hourglass and not a second clock, because one glyph for both a length and a time of day
left "1 hr" to be read as either. The pill has no fill of its own, only its edge, so it
is the card's colour: raised paper at rest, `paper-sunken` with the rest of the card
while the card is under the pointer, here or on the map, and `terracotta-100` while the
place sheet is open on the stop. Filled with raised paper it
stayed at the card's resting colour while the card around it sank. With the pointer on
the pill itself the card does not sink, so the pill is raised paper with its edge in the
accent, as it always was. In the note's field Enter writes the note, as leaving
the field does, and Shift and Enter start a new line; on a phone, whose keyboard has no
Shift and Enter, Enter starts one. Removing is immediate: a stop is a search away from
coming back, and a dialog asking twice would be a modal over something editable in
place. The card goes as its cross is pressed and the next one's cross comes up under the
pointer, so the second press of a double press is never taken for a press on that one.

A stop is moved by dragging its card, along the day or onto a day in the strip. With a
mouse the whole card is the handle: over it the pointer is the hand that grabs, closing
while the button is held, and over anything on it that can be pressed, the tools, the
pills, the note's offer and the next place's slot, it is the hand that points, as on
every button; in the note's field it is the text cursor. The card's tooltip says what
dragging it does, "Drag to reorder, or onto another day", over the card itself and
never over what can be pressed on it, which says nothing or its own name. A reader,
who cannot move a stop, gets the plain arrow and no tooltip. There is no grip under a
mouse, since the card itself is dragged. What the pointer carries is a picture of the
card at half strength, held by the point it was taken by, so the strip of days and the
cards it passes over show through it and the day it is being taken to can be read; the
browser's own picture was the card solid, and hid the strip. The card itself stays where
it was, faded to 35 percent, until it is let go. The card it is over, where it would
land, sinks to `paper-sunken` and takes the accent's dash at 2px for its edge, drawn
just inside the card in place of its hairline, which goes clear under it: one line, as
a day in the strip has under a drop, over the open card's colours as well. It was a
solid edge in the accent with a dashed ring 3px out round it, which drew the place
twice and never matched a day's.

A touch screen as wide as a desk has no drag of its own, so there a grip between the
two tools carries the card under a finger: the card goes where the finger takes it, on the shadow of
what floats, the card it is over is outlined as a drop is under a pointer, and letting go
puts it there, brought into sight if it landed past the edge of the list. Carried up
over the strip, it goes under it, and the day the finger is over is outlined as under
a pointer, and letting go takes the stop to that day. Held near the
top or the foot of what can be seen of the day, the day scrolls on under it. A press on
the grip that goes nowhere is only a press. A phone's cards have no grip: a stop is
moved from its place's sheet (see Layout).

When the day leaves is set where that time shows, on the day rather than above it: on
the start point's time when the day has one, and otherwise on the first stop's arrival,
which with nothing before it is the moment the day sets out. One of the two carries it,
never both, and it defaults to 09:00. For someone who may edit, that time is a button:
the time in the times' own face and step with the stay's 12px chevron after it, and no
edge round it, as on a phone. On the start of the day it is in the colour of the row it
stands on, sage 800, the chevron in the same, as a phone's start is; on the first stop of
a day with no start, in the card's times' `terracotta-700`, the chevron in the arrow's
`terracotta-700` at 65 percent, quieter than the time as the stay's chevron is quieter
than its words. Under the pointer, and while the picker is open, it stands on the next
tint of its colour, a step down from what it is on: sage 200 on the start's sage 100
row, and `terracotta-200` on the card, as a phone's first stop takes it. Neither the row
nor the card sinks under a pointer on one of its controls, so the fill is laid on them
as they are at rest. The picker is the same two columns the stay opens,
hanging from the button's right end, its chosen rows filled in the 800 of the same
colour with the digits in `paper`, sage under a start and the accent's under a first
stop, and the row under the pointer in its 100. The button takes
exactly the room the plain time takes: it is 24px tall, the least a pointer's target
may be, with the time in its middle, its edge drawn in nothing, and all it adds over
the time's own line height given back by its margin, half above and half below, so
the time sits where a reader's plain time does. The tools under it stand 5px under
the times rather than 2px, clear of what the button adds, so the two are never one
press apart; nothing else on the card or the row moves. Across, the
whole times line is 7px apart as it is seen: the button's side to the time, the time to
the chevron, the chevron to the button's side, that to the arrow, and the arrow to the
next time.
The chevron and the arrow carry some margin inside their own boxes, so what is written
is 6px of padding on the left, 5px before the chevron as before the arrow, and 4px
after it. A reader
without the edit link gets the plain time in both places.

The last card on the day ends with the stop that would come next, as a slot in the
discs' column. Under the disc, with nothing drawn between them, is the number that stop
would get, in a 30px circle drawn 1px, dashed, in `terracotta` at 55 percent, the weight
a hovered card's edge is drawn at. The digit is
the disc's face and step, in `terracotta-700`. Beside it, on the left edge of the name
above, **Add a place** at the small step in `terracotta-700`, the stay's step, and at
the right, "from" and the time this stop is left, at the micro step in `ink-muted`, the
step the opening hours are in. That is when the way to the next place would begin, not
when the next place would start: the leg between them comes first. The slot is the
card's second row, 13px under its body, as far as the body is from the card's edge. The
whole row is one button that takes the traveller to the search field. Its name begins
with what it shows, in the order it is read, "Add a place from 10:38", then the stop it
would be and the place it comes after, so voice control finds it by its words and a
screen reader says what is seen; a phone's slot is named the same way. The number in
the ring is drawn by the stylesheet rather than written in the page, since the name
says it already and, written first, came before the words. It runs from the
ring's left edge to where the times end, and the time sits 10px in from that end, as
the stay's words do from its edge. Under the pointer the row is a pill as tall as the
ring in `neutral-200`, the fill the card's tools take under the pointer, and the ring's
dash takes the whole accent, as every dashed control's does; the words stay as they
are. With the keyboard on it the focus ring draws the same pill, with no fill, as on
every other control. The card behind it does not sink the way it does under the
pointer, and this stop's marker on the map is let go: the slot is about the stop after
this one. It is on the last card because that is where a place found in the search
goes, and it is the one control on a card about the day rather than the stop. A reader
without the edit link does not get it.

A leg opens. Closed it is one line hung on the thread, 58px from card to card, with
nothing drawn round the line. On the thread, level with the words, the way's glyph on a 26px disc in
the leg's own ink, the ink its line on the map is drawn in: the glyph in it outright and
the disc a 16 percent wash of it over the panel's ground, so the disc is solid and the
thread passes behind it, as a bead on a string. Beside it, on the edge the legs' words
keep, the way's name with a chevron after it on a pill the shape of the stay's on the
card, 32px tall, the name at the small step in 600, in the warm grey a leg is drawn in:
`neutral-200` inside an edge of `neutral-300`, going a
step darker under the pointer and while the panel is open, `neutral-300` inside
`neutral-400`. Not the cards' raised cream, in which it read as one more stop, and not
the accent edge a card and the stay's pill take under the pointer. It is the
button that opens the panel, titled "Change how you get there". It was the bare name,
a pill of `neutral-200` only under the pointer, which left nothing to say it could be
pressed until it was pointed at. The line is 13px from the cards above and below it, so
the pill keeps the 58px. Then how long it takes and how far, "48 min · 45 km", at the body
step in `ink-muted`; and on the times' right edge **Google Maps** at the body step in 600
`terracotta-700` with an arrow going up and out, the leg in Google Maps at the moment
the day sets out on it, in a new tab, titled "Google Maps directions", the words it
is read out with. It said **Live times** until someone trying the planner could not tell
what that meant: it named neither what opens nor where, a drive or a walk has no times
to be live, and what opens is the day planned rather than now. A reader gets the name without the chevron. Under
the pointer, here or on the map, the disc takes a 2px ring of its ink, as the line on
the map is drawn heavier. A leg that cannot be made says so in place of the name and the
times, with **Change** after it for someone who may edit, and has no disc, since it has
no line on the map. Open, unfolding from the line (see Motion), it is a panel in the pill's grey, `neutral-200` inside an edge
of `neutral-300`, so the pill and what it opens read as one thing, of every way of
covering the same ground, one tile each, carrying the mode, the time and the distance,
with the one in use filled with `terracotta-100` inside a 2px edge of `terracotta` and
its dot filled, as the phone's sheet marks the way in use. It was raised paper inside a
thinner line, the lightest grey in a grey panel, found by its outline alone. The others
sit on the panel's grey behind a hairline and go a step darker under the pointer,
`neutral-300` inside `neutral-400`, as the pill does; a hairline that only darkened was
too little to see. Choosing leaves the panel open, because the outline
moving and the times below changing are the answer and trying a second mode should not
mean opening it again. Collapse is what closes it, as the way's name above it does. The
outline and the times move as a way is pressed, since every way's time is on the page
before one is chosen, and nothing in the panel waits. Turned away, the choice goes back
and why is said under the panel, or under the line once the panel is folded.

## The editing link, kept

A trip the front page has just opened is drawn with one thing over it before
anything else: **Save your editing link**. There are no accounts, so the link in the
bar is the only way back to changing the trip, and nothing said so until someone had
lost one. It is said once, as the trip arrives, while the link is the one in the bar
and nothing is planned yet. The front page's redirect marks the address `?new`, and
the planner takes the word back off as it reads it, so the address bookmarked, copied
or loaded again is the edit link alone and never asks a second time. A trip opened
another way is not asked about: an assistant opening one is told to hand its links
over.

It is laid over the page as a question is, a card 400px wide in the middle of the
page on a desk and a sheet up from the foot under its handle on a phone, coming and
going on a question's timing. The page behind is dimmed with `ink` at 30 percent and
not blurred: nothing here is about to be lost, and the blur is kept for the questions
before what cannot be taken back. It stands over every layer of the page, at 60, the
search's 50 on a desk included, since it arrives with the page and may be put in the
document before it. The card itself takes the focus rather than one of its buttons, so
a screen reader reads its heading and why, and a ring on a button the page opened with
does not read as a choice already made; the keys then go round inside it until it
goes.

The heading in the display face at the lead step, and under it why, at the body step
in `ink-muted`. Then the link as the Share page gives it: "Editing link" over a sunken
pill with the round button that copies it, the tick in sage for two seconds once it
has. Under the pill the two other ways to keep it, each with its glyph before it.
**Email it to yourself**, bold at the body step in `terracotta-700` as a leg's Google
Maps link is, unfolds as it is pressed into "Your email address" over a sunken pill
like the link's, the field at the small step (16px on a phone, under which a phone's
browser zooms into a field) and at the pill's end **Send** on the accent's solid pill,
which says "Sending" while it goes. plan2go then sends both links to that address, and
keeps the address nowhere. Sent, the form gives way to a tick in sage 800 and "Sent to
the address, and to look in spam if it is not there", which takes the focus; a refusal
is said under the field at the meta step in `terracotta-800`, the field taking the focus
back with what was typed still in it. Folded, the panel is no taller for whoever copies
the link instead. Where no email service is set up, the same words open a new message
in the traveller's own mail app, with both links in it and nobody filled in. The bookmark is said
rather than pressed, since only the browser can make one: "Press ⌘D to bookmark this
page" where the pointer is fine, the keys on a sunken cap in the body face, and Ctrl+D
off an Apple keyboard; "Bookmark this page from your browser's menu" where it is a
finger. Then, at the meta step, that anyone with the link can change the trip, and
where the read only one is. **Done** at the foot is a word, as a question's way out
is, since none of the ways to keep the link is pressed for the panel to go; Escape
and a press on the dimmed page put it away too. In a window too short for it, a phone
on its side, the panel scrolls inside itself, so Done is never out of reach.

## Shown before it is saved

Everything done to what is on a day is on the screen as it is asked for, and saved after:
a place added or taken off, its start or its end set or taken off, a stop moved, how a leg
is travelled, how long a stop lasts, the note on it and when the day leaves. So is a day
added to the end of the trip, a day moved to another city, the trip's dates, the days they
take off included, a name given to the trip, two days swapped, a day started over or
deleted, and the trip deleted. Saving takes a quarter of a second, but working out the new
travel times takes a second or two, and a day that showed nothing until then, or stood
faded and locked, could not be planned as fast as it can be thought about. What cannot be
taken back asks first, and once the question is answered it is done at once as well.

A start or an end is on the day by the name and the address it was chosen by, as a place
added from a row of the search is, and the leg to it or from it says "Working out how to
get there" until the server has answered. A place the trip already goes to is the trip's
own at once, where it is and with its hours. Where a day ends is offered to the next day
as its start, which takes it only if it has none of its own, and that is shown at once
too. A place chosen for an end it is already at changes nothing and is not sent.

A day added is in the strip and opened as the plus is pressed: the day after the last,
empty, leaving at 09:00 and in the city the last day is in, as the server makes it, and it
can be planned straight away. The second press of a double press adds no second day, since
the plus slides along after the day it added. A trip as long as a trip may be says so under the strip at
once, "A trip runs to 365 days at most. Delete a day before adding another.", and nothing
is sent.

A day moved to another city is in it as the city is chosen, and so are the empty days
after it that were in the same city, up to the first with a stop on it, as the server
moves them: their names in the strip, their dots in the colour the city takes, and the
city on the search's pill. Where it is waits for the city to be looked up, since the
city's search finds names: the map stays where it was until then, and the search's list
of what the city is known for says it is looking. A city the trip already goes to is where
the trip has it at once. Nothing on the days moves, and none of their times, since a city
does not change the clock a trip keeps. The panel it was chosen in is put away as it is,
so a refusal is said in the corner, "Day 2 was not moved to Hue".

New dates are on the trip as they are saved: each day takes the date of its place in the
trip, days are added at the end in the city the last day is in, and days are taken off
the end with whatever is on them, which the notice over Save dates or Save trip has said
before it is pressed. Every walk and drive is as long on another day, so the times they
lead to are exact at once; public transport is caught at another moment and asked about
again, and is drawn at 55 percent, with the times after it, until it is answered. The
calendar on a desk and Edit trip on a phone are put away as the dates are saved, so a
refusal is said in the corner, "The trip's dates were not changed", and the days they took
off come back. They take off only the stops that notice counted: a stop put on one of
those days somewhere else meanwhile, in another window or by an assistant, keeps the day,
and the dates are refused, "Stops were put on the days these dates take off, so the dates
were not changed. Choose them again to see what they take off." A place open in the sheet
on a day taken off goes with it, and the open day, if it was one, gives way to the trip's
new last day.

A day started over is empty as the question is answered, leaving at 09:00, in its city
and at its place in the trip, and can be planned again straight away. A day deleted goes
at once with everything on it, and every day after it moves up a place onto the date
before, its walks and drives exact and its public transport asked about again, as with
new dates; the day that takes its place is opened, or the one before it when the last
day went. A place open in the sheet on either day goes with it. Either takes off only the
stops its question named, as new dates do: a stop put on the day somewhere else
meanwhile keeps the day as it is, and the change is refused, "Stops were put on this day
since, so it was not reset. Reset it again to see what comes off." The question has gone
by then, so a refusal, which brings the day back as it was, is said in the corner, "Day 2
was not reset" or "Day 2 was not deleted".

Two days swapped in the strip are in each other's places as the day is let go, each on
the date of its new place, its walks and drives exact and its public transport asked
about again, as with new dates, and the open day stays open wherever it went. Nothing on
either is held still meanwhile: a stop on one can be moved, and another day picked up,
straight away. A swap the server has already, sent twice or caught up with, is not
swapped back. Refused, the two go back, and why is said under the strip.

A name given to the trip, in its field on a desk as the field is left or Enter is
pressed, or on a phone's Edit trip, is the trip's at once, however many times it is
changed while the last is still being saved. An empty name is refused under the field,
"Give the trip a name.", and nothing is sent; one the server turns away is said in the
corner, "The trip's name was not changed", the field going back to the name the trip
has.

The trip deleted goes to the front page as the question is answered, and is deleted on
the way. Turned away for anything but being gone, too many changes at once or the server
not answering, it is asked for again, a little later each time and then every minute, for
as long as the page is open, wherever it has gone since: nobody is taken back to the trip,
and nothing is put on a page that is not the planner's. Closing the page before it is
deleted asks first. One the server says is not there was deleted already, somewhere
else.

What is certain is drawn as certain, and only what is not looks unfinished. Every time
up to the first leg that joins two places it did not join before is exact, worked out in
the browser by the engine the server runs, so a place added to an empty day, or a stop
dragged to the top of a day that starts at it, has its times at once. So has a whole day
walked and driven when a stay on it is made longer or it is set to leave later, since a
walk or a drive takes as long whenever it is made. Public transport does not: it runs to a
timetable, and one now caught at another time is asked about again. Until that is
answered, how long it takes is drawn at 55 percent, on its leg and beside the other ways,
and the times after it are worked out from it and drawn the same. A leg with new ends says
"Working out how to get there" at the small step in `ink-muted`, in place of its way and
its times, and is as deep as a leg with its way on it. On a desk it has no disc, and on a
phone the bare one a leg that cannot be made has. Past it a stop keeps the times it last
had on this day, and any conflict found with them, at 55 percent, the strength a whole
day waiting on its times is drawn at. A stop that was not on the day has no times to
keep, and the room they will take is left empty. When the day ends and when the next
place could be set out for go the same way, and an end the day did not have, or had at
another place, has no time there to keep. Nothing moves as the answer lands, and
nothing is locked meanwhile: no control fades or waits for the last thing done with it,
and the next change can be made straight after. No day is ever faded whole.

A place opened on a phone says it in words, "Day 1 · working out the times", since the
day around the stop is not in sight to say why its times no longer stand.

On the map the markers take their new numbers at once. A leg being worked out has no
line, since its pattern is its way. A place added from a row of the search has no marker
until it has been looked up, since a search finds names and not positions; one added from
its sheet has. A start or an end is the same, and has its marker at once where the trip
already goes there. While only the order has changed the map keeps its view, the places being
the ones it is already looking at, and is framed again once the new roads are known. A
way chosen is drawn and framed at once, its road being known. A stay or a leaving time
changes nothing on the map, which is then left exactly as it is, wherever the reader has
moved it, both as the time is set and as it is saved.

A picker's columns are put away by a press anywhere else, and the day moves as they go. It
moves once that press has landed: a warning unfolding in the middle of it took whatever
was being pressed out from under the pointer, and the press was lost.

Moves made while another is being saved are saved together, as the order each day ends
up in, so the times are worked out, and paid for, for that and not for every order the
day passed through. So is one thing chosen over and over: of three ways tried on a leg
while the first is being saved, only the last follows it.

A change refused goes back, and why is said under the control that was refused, as every
refusal is: at the foot of the search's list, on the stop's own card, under the leg or the
end of the day it is about, under the leaving time, under the strip, under the sheet's
stepper or its pills. It is brought into sight as it unfolds. By the time the answer comes
the control may have gone, the list put away, the sheet slid off or another day opened, or
it may be under something, another of a phone's views or a place opened since; and a stop
taken off always takes its control with it. Then, and only then, it is said in the corner where Saved is said: a block of `terracotta-200` at the `chip` radius
under `shadow-md`, what did not happen in 600 over why and what to do about it, "Cafe
Sydney is not on Day 1", "Taronga Zoo is still on Day 1", "The way to Taronga Zoo was not
changed", both at the meta step in `terracotta-900`, and a 32px round
button that closes it. It is as wide as the day's cards on a desk, and on a phone as wide
as the page less its margins, 600px at most, 12px over the bar of views. It stands over
everything, a sheet opened since included, and stays until it is closed or the next
change is made. It is not a toast for something already on the screen: nothing else there
says why the place went.

Closing the page while a change is shown and not yet sent asks first, in the browser's
own words. That is only while another is being saved, for the moment after a press of
the stepper, or while the connection is down: one already sent with the connection up is
saved whether or not the page is still there.

### With the connection down

A change made with the connection down is shown as ever, and kept: it is not taken back,
and nothing says it was refused. It is sent once the connection is back, which the page
checks for every few seconds, and the ones made after it follow in order. Every change is
said as what it comes to, so one that reached the server before the connection went, and
is sent again because its answer never came back, is made once: a place, or a day added,
is added once, two days swapped are not swapped back, and a day started over and planned
on again since is not said to have been refused.

For as long as the connection is down, the corner where Saved is said holds a pill of
`ink`, as the bar of views is, with its words at the label step in `paper`: "No
connection · saving once it is back" while any change waits, and "No connection" while
none does. It is about the page rather than about a change, so it is neither sage nor
terracotta, and it stays, which nothing else in that corner does: the day keeps room at
its foot for it, so scrolled to its end its last line stands 12px over the pill, as the
pill stands over the bar. Saved takes its place once the changes have gone. A screen
reader is told the same in full: "No connection. Your changes are kept on this page and
saved once the connection is back." On a phone's map view it is not drawn, as Saved is
not; the cards along the map's foot show the changes as they are made.

The changes still waiting are kept in the tab as well, in its own storage, which a
reload keeps and closing the tab empties, and never with the key, which stays in the
link. A page reloaded before they went, or put away by a phone and opened again, shows
them as it opens and sends them. One the server turns away by then, a stop taken off the
trip elsewhere meanwhile say, is said in the corner, as a refusal with nowhere else to be
said is: "The time at Taronga Zoo was not changed", "That place was taken off the trip in
the meantime."

A part of the page fetched only when it is first wanted, the map or the export, whose
code does not arrive leaves the rest of the page as it was. The map says "Could not load
the map. Your stops are saved, reload the page to try again." in its place, and the
export does not open and says in the corner "The export did not open", "Part of the page
did not load. Check your connection, then reload the page and export again."

### Changed somewhere else

A page left open on the trip is kept up to date with changes made to it somewhere else:
by someone else holding a link, in another window, or by an assistant through the MCP
route. It asks how many times the trip has been changed every 3 seconds while somebody is
at it, or the trip has changed in the last two minutes, every 10 once nobody has been,
and not at all after twenty minutes with nobody there, nor while it is out of sight or
the connection is down; coming back into sight, back into use or back online, it asks at
once. When the trip has changed, the page is drawn again in place, with whatever is still
being saved from here laid over it as before, and never while a change of its own is on
its way or a stop is being carried, when it catches up as soon as they are done. A note
being typed keeps what is typed. Nothing on the screen says the trip was changed, since
the change itself is there to see, and a toast for it is banned; a screen reader is told
"Updated with changes made elsewhere."

## A place, opened

A stop, or an end of a day, can be opened to see what its place is like, from **About
this place** on its row or by pressing its marker on the map. What opens is a sheet over
the left edge of the map: a card 408px wide, standing 8px in from the map's edge and
8px short of the top and bottom of the window, rounded at the `panel` radius and edged
with `rule` under `shadow-md`, with the map still in sight beside it, and the whole
window on a phone. On a desk the stop card or the end's row it was opened from is
marked for as long as the sheet is open on it, put aside included, as the marker on the
map is held (see Components). The map goes to the place the sheet is open on, in what is
left of it beside the sheet, so nothing it is showing is under the sheet: a place a search
is looking at, and on a desk a stop or an end of the day being shown as well. It slides
over until the place stands in the middle of that part of the map, at zoom 14 at least,
or closer if the reader had come closer, so the streets round it can be read. Framed with
the whole day, a place on a day that runs out of town was a dot in a map of everywhere
else. Opening another place takes the map on to it, and closing the sheet frames the whole
day again. A stop on another day, which the sheet stays open on across the tabs and the
map does not draw, leaves the day framed; on a phone the sheet is the whole window, and
the map is not moved for it.
The search field stays in the map's corner, floating over the top of the sheet: a 48px
pill, 16px in from the sheet's sides and 20px down from its top, so over the sheet it
sits in it the way a map search sits in the panel it opened, and over the map alone it
is the same field in the same place. Inside, the sheet keeps 24px at each side. While
the sheet is open the field holds the place's name, as a map search does: the place is
what was searched for, whether it was found in the field or opened from the day, and
the cross on the field is what closes the sheet, drops the pin and empties the field. It slides in from the left and slides back out the same way. On a desk the tab
on its free edge, halfway down, pointing the way it goes, puts it aside rather than
closing it: the map is seen whole, exactly as it was, and the pin, the name in the
field and the place stay; the tab waits at the window's edge, pointing back, and
brings the sheet back, as does opening anything. The map is framed for a sheet
opening or closing and never moved for one going aside or coming back. On a phone a round button
of raised paper in the top left corner, pointing back the way the sheet goes, closes it,
and so does Escape anywhere; there the picture is 300px tall, and a stop's own part of
the sheet stands under its name (see Layout). The picture comes first because it answers
fastest; then the name, the kind of place and its rating out of five with a filled
terracotta star; then the sentence the provider has for it, a strip of more pictures, the
address and the ways to reach it, and what people say, each with their stars and how
long ago. The last of the ways to reach it, **Open in Google Maps**, at the meta step in
600 `terracotta-700`, opens the place in Google Maps in a new tab, with the 13px arrow
going up and out that the legs' links have, 4px after the words, on a desk and a phone
alike. Any picture opens as large as the window allows, with the next and the last a
press or an arrow key away. Nothing in the sheet changes the trip. It is asked for when
opened and never before, because it is the dearest question the place provider answers,
and it is shown whole once its words and the pictures in sight are all here rather than as
they arrive. A picture is asked for when it is first in sight, since each is paid for every
time: further along the strip a picture is a tile of `paper-sunken`, its own size from the
start, until it is scrolled to and arrives. Opened large, a picture the strip has shown is
there at once, soft, and sharpens; one it has not is drawn as it comes, on a frame of paper
at 10 percent already its own shape. A picture that does not come is left out of the sheet as
though the place never had it, with no broken mark and no gap, and where none came a line at
the meta step in the strip's place says so and where they can be seen. Every picture and rating in it is credited to where it
came from.

A trip can move between cities, so every day is in one: its own once it has been moved,
and the city the trip was opened in until then.

The search on the map is drawn to the design file for it, "PlanToGo search bar", in
everything but size: the colours, edges, shadows and movement are the file's, and the
sizes are this product's, so the bar keeps its 48px and the width that sits it over
the place sheet, and every word stays on the type scale. What is in the two panels under
it is the exception, and keeps the product's own list, described below; the panels
themselves are the bar's. Its palette is its own and lives in `place-search.css` and
nowhere else: a surface a step warmer than `paper-raised`, which the bar, both panels,
the chips and the arrows share; a tint of the accent for the pill and anything held
down; a warmer tint still, `#f8ebdd`, for the row or arrow under the pointer; and the
ink and the accent mixed to the strengths the file gives them.

The bar: the surface inside a 1.5px edge of ink at 6 percent under a soft shadow, and
while it is in use, typed in or with either panel open, the edge takes the accent at 60
percent and a 5px glow of the accent at 12 percent rings the search's lift, `0 10px
30px` of ink at 16 percent. The edge is drawn inside the bar rather than as a border,
so it takes no room and the panels hang from the bar's own outer edge; the bar is
padded 6px, and the pill stands 6px in from its edge. In it, in order: the city pill; a 22px hairline; the glass, which takes
`terracotta-700` while the field has the cursor; the field, whose empty words say
"Search for a place" and turn the kind of place over every few seconds, through the
quick searches whose word also finds them when typed: cafés, museums, hotels. The
words leave the city to the pill beside them, which already says it, so they fit
whatever the city is called; the field is never narrower than its longest words,
"Search for a place", and on a narrow screen or in a city with a long name the pill
cuts its name short first. Then a spinner of the accent while a search or a look is
running, and the cross once anything is typed. "/" from anywhere that is not a field
brings the cursor to the search, with nothing in the bar to say so. While the bar is in
use nothing under it is dimmed or covered, as a map's own search leaves the map: a press
anywhere outside it, or Escape, closes everything, and nothing stands in the press's
way, so the map is dragged in the same movement, a card or a button answers as it would,
and the day beside the map scrolls under the wheel with the search still open. A press
on the map that only closes the search does nothing else to the map, as a press beside
any open panel does.

The city pill: the city's dot and name in bold on a tint of the accent, darker under the
pointer, pressing in a little when pressed. Open, it turns to the accent's deepest brown
with its words in warm paper, its dot takes the lighter tint of the city's colour and
its chevron turns over. Choosing a city pops the dot with a ring of its colour spreading
from it and slides the new name in, which is how the move is told: nothing else on the
page announces it, since the pill and the day already show it.

The panels, the places the field finds and the cities the pill offers, hold the
product's own list rather than the file's, drawn from one set of classes in
`place-search.css`, so the two cannot drift apart. The panels themselves are the bar's,
so the bar and what it opens read as one thing: each hangs from the bar, exactly its
width and 8px under it, or 8px under the quick searches where they stand between the
two, on the bar's surface inside an edge of ink at 10 percent at the `panel` radius, at
the same lift as the bar in use, there or not there with no movement, and no taller
than 330px, past which its rows scroll.

A change from a row that does not happen, a place that was not added or a city the day
did not move to, says why in a notice at the meta step at the foot of its panel, 7px in
from the panel's edges and 4px under the rows. Never at the end of the rows, where a full
list scrolled it out of sight. Where the window has the room the panel grows down past its
330px to hold it and no row moves, so the plus just pressed is still under the pointer.
Where it has not, the rows give up the room, and scroll until the row that was pressed
stands over the notice, to be pressed again. On a phone the keyboard goes as it is said,
since it stands over the panel's foot, though not from someone who has gone on typing.

The quick searches: before anything is typed, between the bar and the place panel and
outside the panel, standing on the map on their own, a chip for each kind of place:
Café, Street food, Museum, Temple, Market, Viewpoint, Park, Nightlife, Hotel, Shopping.
A press lists the best known places of that kind in the day's city under "Parks in
Hanoi", in place of the city's best known, and holds the chip down; pressing it again lets go and the city's best known come back. The kind is found by
what the places are, not by what they are called, which is why it is a chip and not a
word typed: typed, "Park" finds the Park Hyatt and car parks. While the kind is being
asked about the panel says "Looking for parks in Hanoi." They stand in one row that
scrolls sideways rather than wrapping, with no scrollbar, exactly the bar's width with
its first chip on the bar's edge, 8px under the bar and 8px over the panel.

The row is drawn to design 10c of "PlanToGo quick search options", in the search's own
palette in `place-search.css`, since it is the search's and not the list's. Each chip
is a pill of the bar's surface inside an edge of ink at 14 percent, on a small shadow of
ink at 10 percent, `0 2px 6px`, since it stands on the map and not on the panel, a 14px
icon of what it finds before its word at the meta step in 600 `ink`, a step under a
place's name so the chips weigh less than the list under them. Under the pointer its
edge takes the accent; pressed, it sinks to 95 percent over 0.12s and comes back as it is let go, as
the city pill does; held down, it takes the city pill's colours, its
tint with the pill's brown words, inside the accent's edge. Colours and edges change
over 0.15s. Where there is more of the row beyond an end the chips fade out towards
it, over 56px on the left and 80px on the right, and a 30px round arrow of the
surface inside an edge of ink at 12 percent, on the chips' shadow, stands 4px in from
that end, warming to the row tint under the pointer, and moves the row on by 240px. The
arrows never take the cursor from the field; a keyboard
goes from chip to chip instead, each scrolled into view as it takes the focus.

The place panel: under the chips, the city's best known places headed "Popular in
Hanoi", and once something is typed and the chips have gone, "Matching places", each
heading at the label step in `ink-muted`, and staying at the top of the panel while the
rows scroll under it, as "Cities nearby" does in the city panel. A row has a pin in the accent at its front, the name at the
small step in 600 over its address at the micro step, the same as a start or end of
the day in the planner beside the map, both wrapping rather than cut short, and at its
end a plus on a 26px round, taking the pill's tint under the pointer, that puts the
place on the day without the look, or a sage tick once the place is on the day. The row
under the pointer or the arrow keys takes the search's warm tint, and the row itself
opens the place. Nothing matching says "Nothing matched. Try the name of the place, or
the street it is on." Adding is said to a screen reader and nowhere on the page, as
moving is, the same sentence whether the plus or the sheet added it: the day's list
takes the place, which is how it is told.

The city panel drops open from under the bar as the design file has it, on a desk and
on a phone: from 8px higher and 96 percent of its size, grown from over the pill, as it
fades in, the fade over 180ms easing and the drop over 260ms on the search's own curve,
and lifts back away the same way however it is closed, nothing in it answering on its
way. Over its rows, a field of its own for typing a city, the slim pill a
start or end of the day is searched for in, 36px on `paper` inside a hairline that takes
the accent while it is typed in, its words at the small step like the names under it,
with its glass in the column the pins stand in and its words where the names start. Under it, headed "Cities nearby", one list of the towns
near the day's city and the best known cities in its country, together and nearest
first, in rows the same as a place's but with the name alone: a pin in the accent, the
name at the small step and nothing under it, and the same highlight. At the far end of
the row, how far the city is from the day's city in a straight line, "58 km", at the
micro step in `ink-muted` with even figures, so a column of them lines up; a straight
line is all it claims, and no time is given, since nothing here knows how the road
runs. Once something is typed the heading is "Matching cities". Every city the trip already goes
to is left out of that list, the day's own among them: the pill already says it, and
the list is for somewhere the trip has not been yet, as is anywhere closer than 15 km,
which is the city's own suburbs. There is no list of either to be had from the places
provider, so both are made from landmarks, each counted to the town its address puts
it in and ranked by how many landmarks each town has: the country's best known
landmarks for its cities, and the places people go to stay on a weekend away from the
city for the towns near it, since asked for anything near a city the provider answers
with the city itself. Each is asked once a day, for each country and for each city,
and kept, and first when somebody opens the panel there: not as a trip is opened or a
day moved, nor as the pointer or the focus reaches the pill, since it is some twenty
places looked up, each paid for, for a panel most trips never open. Until it comes the
panel says "Looking for cities to visit." under its field, where a city can be typed
meanwhile, and the list takes the sentence's place.
Both are rough at their tails, where a town with one landmark can come
up as the hamlet the landmark stands in. Typing a city lists
the cities that match, nearest the day's city first, each the trip already goes to with
its dot in the pin's place and any other with a pin, since a city has no colour until a
day is in it, each with its distance at the end of its row as above, which the provider
measures from the day's city at no charge, and the city the day is in ticked there
instead, where a place's plus stands. Choosing
one moves the day there as it is chosen, the panel going as the pill takes the city's
name, and with it the days straight after it that were in the same
city and have nothing planned on them yet, up to the first that was somewhere else or
has a stop on it (see Shown before it is saved). A later day with a stop has been planned in its city, so it stays,
and the days after it stay with it; the days before the one moved never move, and
nothing on a moved day moves with it. A day added to the end of the trip is in the city
the last day was in. An empty day opens the map on its city, so the next city of the
trip is where the map goes when its first day is chosen.

## The map

A line is drawn between each pair of points in travel order, under the markers. The
pattern is the mode and nothing else, and the colour is the leg:

```
drive      4.6px  solid
transit    4.6px  dash 9 5
walk       5px    dash 0.5 8, round
```

Each leg of a day takes the next ink in this order and the seventh starts again:
terracotta-700, sage-700, terracotta, neutral-700, sage-600, terracotta-900. Two legs
in the same mode one after the other are the same pattern, and where they run along
the same road they were one line; the colour is what makes them two. The order
alternates the accent with sage and the warm grey, so no two neighbours sit on the
same ramp.

One table in `src/features/trip-map/route-style.ts` holds the three pattern rows and
the ink order, and both the map and the key read from it, so a line and the sample
that explains it cannot drift apart. Google draws a dash or a dot as a symbol repeated
along an invisible line rather than as a stroke pattern, which is why each row also
says what shape it repeats, and a dash in the key is the length the map actually draws.
The printed map cannot pattern a line at all, so on paper the colour is all that tells
one leg from the next.

Every leg also states its mode in words in the list, so the pattern is a reminder and
not the only source of the fact.

A day is framed on its lines as well as its places, every point of every route drawn
between them, so a drive that loops out round a bay or onto a ring road stays on the
map rather than running off its edge. The printed map is framed the same way.

The route key sits in the bottom left and lists all three modes, in the order Google
lists them, whenever the day has a line on it. It is the notation, so it does not
change with the modes this particular day happens to use, and its samples are drawn in
the same muted ink as its words: a coloured sample would say the colour meant something.
That is on a desk: a phone has no room for a key under its map, and draws each leg
between the cards of the two places it joins instead, in the row of the day's places
along the map's foot (see Layout). The markers have no key of
their own, because a numbered disc in the order you visit them and a named marker for
the ends of the day explain themselves.

The map's own geometry is styled onto the warm ramp: cream ground, raised roads, sunken
parks, and water in neutral 300 rather than a blue. Photography was tried in its place
and taken out again. It is somebody else's palette, it dictates the page from
underneath, and a product whose whole surface is one warm ramp cannot have its largest
element opt out of it. Every one of Google's controls is off, its keys on the map too,
which takes the "Keyboard shortcuts" button out of the line along the map's foot; the
logo, "Map data", "Terms" and "Report a map error" stay, as Google's terms ask. Ours are
drawn over the map instead: the search in the top left, the route key in the bottom left, and in the
bottom right the button that fills the screen with the zoom pair under it, where a thumb
reaches first. That button is two arrows out to opposite corners, turned back in once
the map fills the screen. Each of those three is a glyph alone, so each is titled with
the name it is read out by: "Full screen", or "Exit full screen" once it is, "Zoom in"
and "Zoom out". On a phone the map is a view of its own carrying none of them, only the
days across its top and the day's stops along its foot (see Layout). What the map is drawn on is not offered as a choice. There is one ground,
and it is the product's own.

## Motion

Twenty-four things animate: reordering a stop, the trip's actions unfolding, a place's sheet
arriving and leaving, the chosen day's pill moving along the strip, on a phone its card
and the chosen fill of the map's row of days, with the day sliding across under them on
a desk and a phone, the pill of a phone's
bar of views moving to the view chosen, a phone's views sliding from one to the next, the
pills of the export's switch and of its page setup's choices moving to the one chosen,
the export's page setup unfolding and folding, a leg's ways unfolding and folding on a
desk, the months of a calendar moving along, the trip's menu turning to a page and back
on a desk and on a phone, the switches of a phone's export being
thrown and the days and a desk's toggles in the export being pressed, the export's bar while its file is drawn, the export's preview on a phone coming in and going back, a phone's sheets coming up from the foot of the window and going back down, and the search on the
map, whose movement is its design file's and is written out under Components and in
`place-search.css`: its glow on and off, a quick search sinking a little as it is
pressed and gliding along when an arrow moves the row, the pill's colours and chevron turning, the
city panel and the panel of places dropping open from under the bar and lifting away
as they close, the panel of places going at once when a place chosen opens its sheet
or an end is set from it, since what it held goes with the field, its
dot popping and name sliding in on a move, the empty field's words turning over, a
and a spinner while it waits; and a panel under a control dropping open and lifting
away, a question coming and going, a stop unfolding into its day as it is added
and folding away as it goes, a note's field growing out of the line that offers it, a
day added sliding into the strip, and a warning or an error unfolding where it is said
and folding away when it is mended. A city's dot
also turns to the next city's colour over 200ms `ease-out` when what it marks changes
city, with the name beside it, so the pill in the search does not flash as days change.

Reordering: `transform` over 160ms `ease-out` on the card being moved and on the cards
displacing around it. Nothing else, no opacity, no scale. A card carried by a finger is
not animated at all: it is wherever the finger is, at once, which is the
finger moving it rather than the page. A day carried along the strip is not animated
either, under a finger or a mouse. Let go on another day, the two change places at
once, and the chosen day's pill slides to wherever the open day went.

The trip's actions: `grid-template-columns` from `0fr` to `1fr` over 200ms `ease-out`,
so the row grows from nothing without anything having to know how wide the buttons are.
It is the one hover transition in the product, and it earns the exception because the
movement is the affordance: a group that simply appeared would read as the row
rearranging itself rather than as something folded away that has opened.

A place's sheet: `transform` from wholly off the left edge of the window to its place,
200ms `ease-out` on opening, and back out the same way, 160ms `ease-in` on closing.
Nothing else moves, no opacity. It is laid over the map, and a sheet that appeared in
one frame read as the map being replaced rather than covered; sliding out is how it
says where it went. The picture viewer it opens is the whole window and appears at once.

The chosen day's pill: `translate` and `width` over 250ms on `cubic-bezier(0.22, 1, 0.36,
1)`, which covers most of the way at once and settles into the rest, so a choice is
answered straight away and still seen to travel. One pill for the strip rather than one
per tab, so choosing a day moves it there rather than one going out and another coming
on, the way a phone app's tab bar moves its highlight. Nothing else on the strip
moves: a day's words and dot are the same on the pill as off it.

A phone's strip has a sliding card of its own, the chosen day's `terracotta-800` fill
as one card for the strip, moving the same way, `translate` and `width` over 250ms on
the same curve, with its height and how far down it is taken from the card as well.
Over the cards rather than under them, since a phone's cards are solid and would hide
it on its way past, and the days' words drawn again in `paper` and cut to it, the cut
moving with it, so whatever day it is over reads in paper on it as it goes. Once it is
laid, the chosen card is drawn as any other under it, so a card it has left or not yet
reached is never a second chosen day. A day being carried leaves its place empty under
it too.

The pill of a phone's bar of views moves the same way, `translate` and `width` over 250ms
on the same curve, to the view chosen, and so does the pill of the export's switch
between the full trip and the cover only, one sliding pill for both (`use-sliding-pill`
in `src/ui`). The words differ on and off each, `ink` on the bar's pill and `paper` on the
bar, `sheet` on the switch's and `neutral-700` beside it, so the words are drawn a
second time in the pill's colour and cut to the pill, the cut moving with it over the
same 250ms: whatever a pill is under reads in its colour as it goes, a choice it slides
past included. Turning the words over as the pill set off left them the pill's own
colour on it until it arrived.

The apps in the starter page's steps for setting plan2go up by hand, on a desk and on
a phone, have one such pill too, the accent's 200 tint slid to the app chosen over the
same 250ms on the same curve. Their words are `terracotta-800` on it and `ink` beside
it, both readable on the tint and off it, so they turn from one to the other over the
same 250ms rather than being drawn twice; the outlines change at once, as a hover
changes one. The steps under the row slide across with the pill, on a desk's card and
a phone's sheet alike, the app left's going out on one side as the chosen app's come
in on the other, a later app's from the right and an earlier's from the left, their
own width and 24px apart, cut to the box they scroll in; another app chosen while
they slide carries them on from where they stand. On a phone the row also
scrolls the app chosen to its middle as it slides, as far as the row goes, so an app
half off the sheet's edge comes wholly into sight with the next beside it. Glass, the
other way a row like this is dressed now, is on the banned list below.

A phone's views, chosen in the bar or left from the export by Escape, slide from one to
the next: they stand side by side in the bar's order, Plan, Map and Export, and the view
on show goes out of the window on one side as the view chosen comes in on the other,
`transform` over the pill's 250ms on its curve, so the views and the pill move as one.
Done as a view transition, which slides pictures of the window before and after, so
nothing fixed to the window on either view is moved itself; the bar of views is a
picture of its own that stays put, its pill doing the moving. A browser without view
transitions changes the view at once. The search taking the window to the map slides
there the same way, from **Add a place**, **Add start point** and **Add end point** on
the day, and from an end's **Change** in its sheet, the sheet going out with the view it
is over rather than sliding out on its own. A phone brings its keyboard up only for a
field focused inside the press, and the map comes a frame after it, so the keyboard is
brought up in the press on a stand-in field out of sight, asking for the search's own
keyboard, and handed to the search once the map is on show.

A day chosen slides the same way, on a desk and on a phone: the day on show goes out on
one side as the day chosen comes in on the other, a later day from the right and an
earlier from the left, over the 250ms on the curve the strip's pill or card moves on,
so the day and the strip move as one. On a desk it is the list beside the map, which
slides inside its own pane rather than across the map; on a phone, the page under the
strip, and on the map the row of the day's places along its foot, whose row of days
has a sliding fill of its own, one `terracotta-800` pill over the chips, the days'
words drawn again in `paper` and cut to it, as the strip's card has. Done as a view
transition too, with what shows the day a picture of its own while it runs, cut to its
own box, and everything else the window as it now is, at once, so the strip's pill or
card, the map and the row of days are seen moving rather than as pictures of before.
What shows the day is named for the transition only while it runs (`day-slide.ts`).

The export's bar: its fill's `width` over 150ms `linear` each time the clock moves it
on, and a spinner beside its words turning once every 800ms.

The switches of a phone's export, what the file includes: thrown, the knob slides to the
track's other end, `translate` over the sliding pills' 250ms on their curve, as the track
goes from one colour to the other, `background-color` over the same, so a switch is seen
to be thrown rather than swapped for another switch the other way.

The days chosen for the file, on a desk and on a phone, and the toggles of a desk's
export, the same choices as a phone's switches under **Include**: pressed, a day or a
toggle sinks to 95 percent, `scale`, as a quick search on the map does, and comes back as
it is let go; turned on or off, its ground, edge and words go from one colour to the
other, `background-color`, `border-color` and `color`, over the 250ms on the curve a
phone's switch is thrown on, so the choice is seen to be made rather than swapped for
another, a day filling with the accent's deepest brown or emptying of it, all of them
at once under **Select all** or **Clear**. A day with nothing on it, which cannot be
chosen, does not sink. Nothing else on them moves.

The export's page setup, on a desk and on a phone: its rows unfold from the line or card
that holds them, the height from nothing to all of it over 200ms `ease-out`, by the grid
row they stand in going from `0fr` to `1fr` as the trip's actions' columns do, so nothing
has to know how tall they are, and fold back the same way; its chevron turns over with
them, `rotate` over the same 200ms. Folded, the rows stay in the page out of sight and
out of reach, which is what lets them fold away rather than vanish. Each choice in it,
the paper, which way up, the map, the words and the ink, has one pill for its track,
slid to the one chosen as the export's switch's is, its word in `ink` wherever it has
got to and the rest `neutral-600`.

A leg's ways on a desk: the panel unfolds from the leg's line the way the export's page
setup does, the height from nothing to all of it over 200ms `ease-out`, by the grid row
it stands in going from `0fr` to `1fr`, pushing the day under it down as it goes, and
folds back the same way, from its pill or from **Collapse**; the pill's chevron turns
over with it, `rotate` over the same 200ms, rather than being swapped for one pointing
the other way. Appearing in one frame, the panel read as the day jumping down under it.
Folded, it stays in the page out of sight and out of reach, as the page setup's rows
do. Nothing else moves, and no opacity. A phone's leg opens a sheet instead.

A desk's calendar, the two months under a dates field, in the planner and on the
starter page alike: moved by a month, by its steps, by Page Up or Page Down, or by the
keys walking a day off either month, the months slide along by one month's width over
the 250ms on the curve a day slides on, the month going out on one side as the next
comes in on the other, a later month from the right and an earlier from the left. One
month's width and not the pair's, since two months share one with the pair before or
after them: slid the pair's width, the shared month went out and came back, two of it
side by side halfway, where slid a month's width it stays put and the months read as
one strip moving along. Done as a view transition, as a day's slide is, the months a
picture of their own cut to their box and drawn on the calendar's paper, so the month
coming in covers the one going out where they meet, and everything else at once; a
press during a slide still lands. A browser without view transitions changes the months
at once (`month-slide.css`).

A phone's calendar, one month at a time, Edit trip's in the trip's menu and the starter
page's sheet: stepped by a month, by its arrows or by the keys, the month slides across
the same way, over the same 250ms on the same curve, a later month in from the right and
an earlier from the left. It moves its own width and the 24px between a desk's two
months, so the month going out and the one coming in pass as neighbours, 24px apart the
whole way, and never stand on each other. On Edit trip's page only the weeks move,
inside the card, under the days of the week, which stay put with the card and the
month's name between the arrows; the card takes the new month's height at once, and the
weeks are cut to it. The starter page's sheet moves its month whole, its name with it.
A month partly scrolled under the steps held over it, or out of the top of its sheet,
changes at once, since its picture would be drawn over whatever hides it.

The export's preview on a phone: `transform` from wholly off the right edge of the
window to its place, 200ms `ease-out`, and back out the same way, 160ms `ease-in`,
however it is put away, at the place's sheet's timing. It is a page the export goes on
to, which the chevron on the card that opens it says, and a phone says that by the page
coming in from the right and going back the way it came; appearing in one frame, it
read as the export being swapped for something else. Nothing under it moves, and no
opacity.

A phone's sheets up from the foot of the window, every one of them: the trip's menu, a
leg's ways, the starter page's calendar and its steps for setting plan2go up by hand.
`transform` from wholly under the window's foot to its place, 200ms `ease-out`, and back
down the same way, 160ms `ease-in`, however it is put away, at the place's sheet's
timing. Appearing in one frame, a sheet read as the page under it having changed, where
one rising over it reads as laid on top, and going back down is how it says where it
went. The page dimmed under it comes and goes with it, its `opacity` over the same
times, so the page is not darkened before the sheet has come up or lit again after it
has gone. The sheet itself has no opacity, nothing on it moves, and on its way down
nothing on it answers. A question asked before something that cannot be taken back
is one of them on a phone too (below). On a desk the trip's menu is a panel under its
button and the calendar a panel under its field, and both drop open from under them
(below); the steps are a card over the page, and appear at once.

The trip's menu on a desk, turning to a page, **Share**, and back: the panel grows from
its corner under the button to the page's size, or shrinks back to the rows', its
width and height over the 250ms on the curve a day slides on, while what it holds
slides across inside it, cut to it as it goes: going on, the rows go out to the left as
the page comes in from the right; going back, by the arrow or Escape, the page goes out
to the right as the rows come in from the left. Appearing in one frame, the page read
as the menu swapped for another panel, where sliding in reads as going on to it. Done
as a view transition, the panel drawn on the box that moves, its paper, hairline,
radius and shadow, so it is never stretched, and the rows and the page pictures of
their own nested in it, so it cuts them (`menu-slide.css`); a browser whose view
transitions cannot nest one picture in another turns the page at once. No opacity.

The trip's menu on a phone, turning to **Edit trip** or **Share trip** and back, slides
the same way inside its sheet, over the same 250ms on the same curve: going on, the
cards go out to the left as the page comes in from the right; going back, by the arrow
or Escape, the page goes out to the right as the cards come in from the left. The sheet
grows or shrinks from what it held to what it holds over the same time, its top and
handle gliding up or down rather than jumping, and what goes out is cut to the sheet.
Done by moving what the sheet holds rather than pictures of it, which a phone's browser
may not nest, so it slides in every browser. No opacity, and nothing on the page going
out answers.

A panel under a control, on a desk and on a phone alike: the trip's menu under its
button, a calendar under its dates, in the planner and on the starter page, the starter
page's cities under their field, and the columns a time is picked from, **Leave at** and
the time at a place. Each drops open from under its control as the search's panels do,
from 8px higher and a little under its size, to its place, as it fades in, and lifts
back away the same way as it closes, the fade over 180ms easing and the drop over 260ms
on the search's curve (`drop-panel.css`). Each grows from where it hangs: the menu and a
time's columns from their corner under the control, a calendar and the cities from
their middle, and from 98 percent rather than 96, since they are wide. Appearing in one
frame, a panel read as the page under it having changed, where one dropping from its
control reads as what the control opened. On its way up nothing in it answers, and it
is taken down once it has gone. Where a phone has the menu or a calendar as a sheet up
from its foot instead, it comes and goes as a sheet does (above).

A question asked before something that cannot be taken back, deleting the trip or a
day or starting a day over. On a desk its card in the middle of the page fades in as it
grows from 96 percent, from its middle, and the page dims and softens behind it over the
same time, `opacity` and `transform` over 200ms `ease-out`, so the page is not darkened
before the question is there to say why; answered or put away, both go the other way
over 160ms `ease-in`, at the sheets' timing. On a phone it is a sheet up from the foot
of the window, under a handle, raised paper rounded 30px at the top, and comes and goes
as every sheet there does (above). On its way out nothing on it answers.

A stop on a day, on a desk and on a phone. Added, its card unfolds into the day with
the leg that comes to it, the height from nothing to all of it over 200ms `ease-out`,
by the grid row it stands in going from `0fr` to `1fr`, as a leg's ways do, pushing
what is under it down as it goes; taken off, it folds away the same way, drawn as it
last was, and the day closes up under it. A stop let go on another day folds away from
this one as the place it left empty. The offer of the next place goes with the last
card: it folds away from a card that a stop has been added after and unfolds under the
new last one, and the words a day with nothing on it says fold away as its first stop
unfolds in their place, and unfold again as its last folds away. Appearing in one frame,
a stop read as the day having been redrawn; unfolding, it is seen to be the one added.
On a desk the list scrolls with it as it unfolds, by the least that keeps it in sight,
until the card stands 16px over the list's foot: a day is as often as not longer than its
panel, and a stop added to the end of one was added where nobody could see it.
Only a change moves anything: a day opened, or the page loaded, is drawn as it is. Moved
by the browser's own animations rather than a stylesheet's (`fold.tsx`), since the
desk's day and a phone's are both in the page and a stylesheet's never runs in the one
that is hidden. No opacity, and nothing on a card going answers.

A stop's note. Pressed, **Add a note** grows into its field, the room it stands in going
from the line's height to the field's over 200ms `ease-out`, cut to itself as it does,
rather than jumping; a field left with nothing in it shrinks back into the line the same
way.

A day added slides into the strip, on a desk and on a phone: the button that adds one
moves along to where it now stands, `transform` over the 250ms on the curve the chosen
day's pill moves on, and the new day is uncovered behind it from its left edge as it
goes, `clip-path` over the same, so the day is seen to be put on the end rather than
appearing there. Days added together, the trip made longer, come in together.

A warning or an error, said where what it is about is: a conflict on a stop's card, a
leg with no route found, and each refusal said under the control that was refused, in
the planner and on the starter page. Each unfolds as the change that makes it does and
folds away as the change that mends it does, over the 200ms `ease-out` a stop unfolds
over, so the change is seen to have done it, and a new sentence in place of one already
there takes its place where it stands. A card drawn for the first time shows its
conflicts as they are. The search's own words in its panels move as the search does, and
a bubble hanging over what is under it appears at once, since it moves nothing.

Nothing else. No transitions on focus outside the search, or on map interaction, and no
other transition on hover. Those changes are instant.

Focus is a 2px `terracotta` ring at 2px offset, visible immediately, on every
interactive element.

The keys move through the page as the pointer does. A panel opened from a control, a
menu, a picker, a calendar or a list under a field, closes when the focus goes on out
of it, by Tab or Shift and Tab, as it closes for a press outside it, and a choice made
in it is written once. A picker's columns, **Leave at**'s and a stop's time's, close on
Escape from the control that opened them as well as from inside them, the focus on
the control either way, and the press goes no further. A question or a panel over the whole page, with the page
dimmed behind it, keeps Tab going round inside it until it is answered or put away,
and Escape hands the focus back to what opened it; so does Escape in the place sheet,
in a leg's ways, which fold, and in the search for a day's end, which, put away by
the focus going on with nothing typed, is put away as an empty note is. Rows that the
arrow keys pick, a list under a field and a column of a picker, are not stops of Tab
each: a list's field is the one stop, and a column's chosen row, with the arrow keys,
Home and End picking another. The search over the map is the page's first stop, before
the map's own controls, as it is the first thing the eye finds there. Reached by Tab,
it waits for typing or the down arrow before opening its panel, whose quick searches
and places are then stops of Tab as before, so going through the page is not twenty
two stops longer for passing it.

Under `prefers-reduced-motion: reduce`, reordering, the sheet, the export's preview, a
phone's sheets up from its foot, the
day's pill, a phone's card and the map's row of days with the day under them, the bar of views' pill and the
views under it, the export's switch, its
page setup and a phone's switches, the export's days and a desk's toggles, which do not sink either, a leg's ways on a desk, a calendar's months, the trip's menu turning to a page, a panel under a control, a question, a stop and the offers that go with it, a note's field, a day added to the strip, a warning or an error, a city's dot and everything in the search are instant too, and the empty field's words stay on
the first of them rather than turning over. The spinner still turns, since it is what
says the search is waiting, and so does the export's, for the same reason; the export's
bar steps rather than slides.

## Print

The printed page is a first class target, not a fallback. The sheets are drawn to the
design for them, "PlanToGo trip PDF", in everything but the lockup and the map, which
are the product's own.

One column. No tabs, no controls, no navigation.

```
@page { margin: 0; }
```

The page has no margin of its own. A sheet carries its margins as its own padding, 48px
over, 56px either side and 32px under on A4, in the same proportion to the page on A5,
and is drawn on `sheet`, a step lighter than `paper-raised`, which runs to the paper's
edge. Behind the sheets the page is `sheet` too, so the hair a sheet is kept short of
its page by reads as more of it. Every row sets `break-inside: avoid`, and every sheet
after the first sets `break-before: page`.

The display face on paper is Fraunces at 900, at its softest and its smallest optical
size, where it is as round and as even as the face the design was drawn in. That face
carries no Vietnamese and this one does. It is the one exception to two families, on the
sheets and nowhere else, and it is fetched when a sheet is first drawn rather than with
every page that could draw one. Body type on paper is Be Vietnam Pro, as everywhere.
Nothing in the display face on paper is set under 1.25 where a place name can reach it,
the trip's name included, since the traveller writes it; only the heading over the list
of days, which is the same three words on every trip, is set tighter. A label over what
it names is in capitals, tracked wide: the trip and its dates at the head of a sheet,
"Route", "Where you sleep", the strip's numbers, the ends of the day. Every size on a
sheet is the design's own at the middle size of words, and the words are printed
smaller or larger by one factor every size is multiplied by, so a sheet keeps its
proportions.

The cover opens on a bar over a hairline: what the sheets are, "Trip itinerary", in
capitals of `terracotta-800` on a pill of `terracotta-100`, and the lockup on the right.
Under it, the trip's name at 60px in the display face, its dates, and what it comes to
as three pills, the days on `terracotta-100`, the cities on `sage-100` and the stops on
`neutral-100`. Then its
route, each stay in a city in order with its dates under it and an arrow in the accent
on to the next, in a line that wraps rather than squeezing its names; a city come back
to is a second stay, and a trip kept before days had cities has no route to draw. Then
where each night is spent. Every day but the last is followed by a night, spent where the next day
leaves from, or where this one finishes when the next leaves from nowhere, and named
with the city of the day before it. Nights in one place one after another are one row,
and nights with nowhere in the plan are one row saying how many.

After the cover, every day of the trip on a line under "Day by day": the day, its city in
the display face in `terracotta-800` over its date, its places, each name cut to what
comes before the provider's dash or bracket, and its hours at the far end. On paper
narrower than A4 is wide, the hours go under the places.

A day's sheet: the head, which day in `terracotta-700` over the city it is in at 40px,
then a strip of what the day comes to between a rule of ink 2px heavy and a hairline,
as many columns as there are numbers: when it leaves; when it is over, in the words of
the row it points at, back by when it ends where it began, finish by when it ends
somewhere else, done by when it ends at its last stop; how many stops; how long is spent
travelling; and on a day with walking in it, how far on foot. With the day summary left
off, the strip goes and its rule of ink stays under the head, as on a sheet that carries
the day on. Then the map if it was asked for, and the day down a column of times. The head carries the trip's name and
never a city's, since a trip's days can be in different cities; the city is the day's
own heading.

The rows of a day: each time in a column of its own on the left, the marker beside it,
and the rest to the right. A stop is when it is reached over when it is left, its number
on a `terracotta` disc, the colour the map marks it with, and its name in the display face, with its address, its hours in
`sage-800` on every stop, a place closed that day included, since the sheets carry no
warnings, then the traveller's note
behind a rule of `neutral-300`. An end of the day is a sage square with the glyph the map
marks it with, the house where the day starts and the flag where it finishes, and the
place on a card of `sage-100` under what it is: leave from, finish at, or back at.
Between two rows, the leg: how long, a length of the dotted thread with the way's glyph
on a disc over it, and the way and how far, which opens the journey in Google Maps. The
words and the glyph are in the ink the map draws that leg's line in, the disc a wash of
it. The thread is `neutral-300` whatever the leg, and unbroken from one place's mark to
the next: it runs on from under a mark to the foot of that place's row, through the
leg's row, to the next mark, touching both. With the legs left off, the rows keep a gap
of their own, and the thread is kept: it runs down that gap to the next mark instead.

A sheet to write on after a day is headed as the day's sheet is, "Notes" ahead of which
day, and ruled every 34px in `neutral-200` from a rule of ink to its foot. Every sheet
ends in the same foot, over a hairline: made with plan2go, as the front door says it,
and which sheet it is of how many, counting every sheet.

Every run of sheets is dealt by measuring it: the cover, whose rows are the trip's
stays; the list of days; and each day. Rows go onto a sheet under what
opens it until the next would not fit, then onto a sheet that carries on under the head
again, marked continued where it picks a list up part way through. A sheet is never
fuller than a page and a row is never cut in two, and a first sheet whose opening leaves
no room for even its first row, which small paper can do to the cover, hands the row on
rather than running past its foot.

The map on paper is a picture of the ground and the routes with nothing on them, wide
and low, a little under three to one, as wide as the rows in a frame 28px round on
`neutral-100`. It is asked for at a centre and a zoom worked out from the day rather than
left to the provider, and the live map's own markers are laid over it where those
numbers put each place: the numbered discs for the stops and the sage squares for the
ends, the house where the day starts and the flag where it finishes. On paper they
are drawn smaller, 21px where the live map's are 26px, since the picture is a strip
across the sheet rather than the whole window. The provider's pins were its own, and
drew both ends of the day as the same green pin.

In ink alone, everything the accents pick out is ink, every tint of them is
`neutral-100`, and the pictures are grey.

The export is chosen in a window over the whole page, under the deepest shadow:
the choices down a column 320px wide on the left, and the sheets on the right exactly
as they will print, redrawn as each choice changes, with the name of the one at the top
held over them. The column opens on a switch of two, the full trip or the cover only,
the chosen one filled in `terracotta-800`, the cover alone being the trip at a glance;
one pill for the switch, slid to the one chosen as the bar of views' pill is (see
Motion), its words in `sheet` wherever it has got to and the rest `neutral-700`.
For the full trip the days follow as chips five across, each its weekday over its date,
every day with something on it chosen to begin with and filled in `terracotta-800`, and
a day with nothing on it dashed and out of reach; beside the heading, a word that takes
all of them, Select all, or none, Clear. Then what the file includes, as eight toggles
two across, each a glyph and its words on one line: the cover page, the route map, the
notes on stops, the travel between them, addresses, opening hours, a ruled page for
notes after each day, and the day summary, the strip of what each day comes to. The route
map, the travel, addresses, opening hours and the day summary are on to begin with, and
the cover page, the notes on stops and the ruled pages off;
one that is on is `terracotta-100` inside `terracotta-300` with its words in
`terracotta-900`, and one that is off is a `neutral-200` outline with its words in
`neutral-500`. For the cover alone, neither the days nor what is included is shown.
Last in the column is the page setup, folded to a line saying the paper, which way up
and the ink, A4 · Portrait · Colour, and unfolding to a track of pills for each of those
and for the size of the map and of the words, the one in force raised on `sheet`, the
raised pill sliding to the one chosen (see Motion); the map's size is offered only for
the full trip. A column longer than the window scrolls
inside itself under a 2px line drawn along its edge, as the day's list does, rather than
the browser's own bar, which took its width out of the column and pushed the choices
left of centre whenever they ran long. Under the column, over a hairline, the
file's name in a field shaped as a pill with .pdf after it, and the button, which names
the one format and what the export comes to: Export PDF · 21 pages. The sheets are drawn
at the paper's own size and the page rule is told the same size and way up, so what is
chosen here is what comes out and nothing is shrunk or turned to fit.

The file is drawn on the server. The export is spelled out in the address of a page
that holds the sheets and nothing else, a browser of our own opens that page, waits
for the sheets to be dealt and every picture on them to arrive, and prints it with the same
stylesheet the preview is drawn with. The file comes back as a download under the name
in the field, so what was looked at and what comes out are one thing, the same on
every reader's machine, and nothing of a print window, no header, no date, no address,
is in it. While it is drawn the column is faded and out of reach, and the
button becomes a bar filling in `terracotta` over `terracotta-200`, with a spinner and
how far along it is, and Cancel under it. The server says nothing until the file is
done, so the bar is paced by the clock, quick at first and slower as it goes, never full
before the file is, and the file arriving fills it. Once the file is saved, a `sage-600`
pill says Saved over the file's name and how many pages it is, for a moment, before the
button comes back. The focus goes from the button to Cancel and back with it, so it
never falls out of the dialog and out of reach of its Escape. A name typed in the field
is tidied as the suggested one is, of what a file system objects to and of a .pdf on its
end, and runs to 120 characters at most, so the file is saved under the name the dialog
says it was. A name cleared from the field, or one with nothing left once tidied, is
said over it, politely, so it is read out once the typing pauses rather than cutting in
on it, in the bubble every field's notice hangs in, above the field rather than below so
it does not cover the button, and over the column, so no room is kept for it and
neither the field nor the button moves when it comes and goes; the field's edge is `terracotta-700`, its focus is that edge turning
`terracotta` as on every other text field, with no ring around it as well, and
the button is faded and out of reach until it has a name, as it is with no day chosen,
saying why to whoever reaches it. One file holds 60 days at most: the first 60 with
something on them are chosen to begin with, and more than that chosen is said under the
days with the numbers in it, the button out of reach until fewer are. A file that could
not be drawn is a sentence under the button saying what happened and what to do, and a
server that answered without saying why is told apart from one that was never reached.
On a phone that sentence is brought clear of the bar of views as it is said.
Closing the dialog while the file is drawn calls it off, and the server's browser stops
drawing it. The browser's own print command still prints the preview while the dialog
is open, and the open day while it is not.

On a phone the export is not a dialog but the Export view, a page of its own under the
bar of views, drawn as the Export tab of design 1b of "PlanToGo iPhone app" draws it,
with every choice the dialog has but the switch of the full trip and the cover alone.
"Export PDF" at the headline step, and under it the trip's name and its dates at the
small step in 500 `ink-muted`. **Days** with **Select all** or **Clear** at the right
in `terracotta-800`, and the days five across, 6px apart: a card for each, rounded at
the `panel` radius inside a 1.5px edge, "DAY 1" at the label step in bold capitals over
its date in bold at the body step over its city at the label step, the number and the
city faded; on `paper-raised` inside `rule`, and filled in `terracotta-800` with its
words in `paper` while it is in the file. A day with nothing on it is dashed and cannot
be chosen. **Include**, and under it one card of `paper-raised` rounded at the `card`
radius holding a switch to a row: its name at the place step in 600, and a track 46px
by 28px, `terracotta` with its knob at the end while on and ink at 18 percent while off,
the knob 22px across on `sheet` under `shadow-sm`, sliding across as the track changes
colour when it is thrown (see Motion). Cover page, Route map per day,
Addresses, Opening hours and Notes, as the design lists them, then Travel between stops,
Notes pages and Day summary, which it has no row for. The page setup folded to its line
on a card drawn as the preview's is. The file's name under its own heading, in a pill
50px tall on `sheet` with .pdf after it, and what is wrong with it said under it. Then
**Export PDF** with the pages it comes to, the download glyph before it, on the accent's
solid pill. While the file is drawn, a card of `paper-raised` saying "Creating" and the
file's name, with **Cancel** at its end and a bar 8px tall filling in the accent under
it; once it is saved, a card of sage 100 with a tick on a disc of sage 600, "Saved" and
the file's name in sage 900, and **Done** at its end, which puts the button back. Not
where the file went, which the browser decides and a phone's may ask about first.
Everything over the button is faded and out of reach from the moment the file is asked
for until Done. Escape goes back to the day, and every other way out is the bar of
views. At the end of the page its last line stands 16px over the bar, as the day's does.

The preview is a card drawn as the setup's is: a page in small at its front, a bar of
the accent over a block of sage where the map is and two lines of ink, then **Preview**
at the place step in bold over how many pages the export comes to, and a chevron. It
opens over the whole window and the bar of views, on the sunken ground the desk's
preview stands on, coming in from the window's right edge as a page a phone goes on to
does (see Motion): **Back** in `terracotta-800` on the left, a chevron pointing left
before the word, which page is in the middle of how many in the middle, "Page 2 of 6",
and **Export** on the accent's solid pill on the right, which puts the preview away and
begins the file, or, with no name to save it under, puts the preview away and takes the
keyboard to the name. However it is put away it goes back out to the right. Under them
the sheets themselves, the same ones the desk's preview draws, one under the next in a
column that scrolls down to the window's foot, as a phone shows a document: every page
as wide as the window less 12px either side, landscape or upright, the pages 12px
apart, the first 12px under the bar across the top and the last 24px over the window's
foot, or clear of the phone's own edge there where that is more, each on the deepest
shadow. "Page 2 of 6" is the page in the middle of the window. Design 1b had the pages
side by side in a row that snapped to each, which kept a page short enough for the
window's width, so a page of A4 stood in the middle of a tall window with as much empty
ground over it as under it. Escape puts it away. Until it is opened the sheets are laid out unseen, for the count and for the
browser's own print command, which prints them while the view is up, the preview open
or not.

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
