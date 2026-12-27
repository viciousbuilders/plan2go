# Layout on a phone

Part of [DESIGN.md](../../DESIGN.md): the planner below 1024px. From 1024px up, see
[Layout on a desk](layout-desk.md).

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
links", on denim 200 and 800; **Add to Home Screen**, "Open this trip from an icon", on
lagoon 200 and 800, only on a phone or tablet with a Home Screen and not on a trip
opened from one; **New trip**, "Start planning another trip", on sage 200
and 800; and **Delete trip**, "Remove this trip and all its days", its disc in
terracotta 200 and its name in `terracotta-800`. The last card stands 24px over the
sheet's foot, as every sheet up from a phone's foot ends, the leg's, the calendar's and
this one's, or clear of the phone's own edge there where that is more. Export is not one of them, since it is a view in
the bar. Edit trip and Share trip turn the sheet into their page, under the page's name
and an arrow back to the cards: "Plan your trip" and "Share this trip". Add to Home
Screen turns it into "Add to Home Screen", three steps saying where the browser's own
menu is, since on an iPhone only Safari's Share adds a page: each step's number in
`ink-muted` in a narrow column, as the front page's steps have it, the words at the
body step, ten apart, and a name on the browser's screen in semibold with the
browser's glyph beside it at the default weight. Where Chrome on Android has offered to
install the trip, the card calls up Chrome's own dialog instead, the sheet put away
first. Share this trip,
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
