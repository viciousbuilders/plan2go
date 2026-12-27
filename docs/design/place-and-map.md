# A place and the map

Part of [DESIGN.md](../../DESIGN.md): a place opened in its sheet, the search on the map,
and the map itself.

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
