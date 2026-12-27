# Print

Part of [DESIGN.md](../../DESIGN.md): the printed sheets, and the export that makes them.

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
the cover page, the notes on stops and the ruled pages off; one that is on is
`terracotta-100` inside `terracotta-300` with its words in `terracotta-900`, and one
that is off is a `neutral-200` outline with its words in `neutral-500`. For the cover
alone, neither the days nor what is included is shown: the switch turned to it slides
them out to the left as the page setup comes up into their place, and turned back slides
them in again, the sheets drawn for it once the slide is done (see Motion). Last in the
column is the page
setup, folded to a line saying the paper, which way up and the ink, A4 · Portrait ·
Colour, and unfolding to a track of pills for each of those and for the size of the map
and of the words, the one in force raised on `sheet`, the raised pill sliding to the one
chosen (see Motion); the map's size is offered only for the full trip. Opened, it is
brought into sight by the least the column can move, never past its line. A column
longer than the window scrolls inside itself under a 2px line drawn along its edge, as
the day's list does, rather than the browser's own bar, which took its width out of the
column and pushed the choices left of centre whenever they ran long. Under the column,
over a hairline, the file's name in a field shaped as a pill with .pdf after it, and the
button, which names the one format and what the export comes to: Export PDF · 21 pages.
The sheets are drawn at the paper's own size and the page rule is told the same size and
way up, so what is chosen here is what comes out and nothing is shrunk or turned to fit.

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
on a card drawn as the preview's is; opened, the page goes on with its rows as they
unfold, by the least that brings them clear of the bar of views, never past the card.
The file's name under its own heading, in a pill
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
