# Motion

Part of [DESIGN.md](../../DESIGN.md): what moves, and how.

Twenty-five things animate: reordering a stop, the trip's actions unfolding, a place's sheet
arriving and leaving, the chosen day's pill moving along the strip, on a phone its card
and the chosen fill of the map's row of days, with the day sliding across under them on
a desk and a phone, the pill of a phone's
bar of views moving to the view chosen, a phone's views sliding from one to the next, the
pills of the export's switch and of its page setup's choices moving to the one chosen,
what the cover alone leaves out sliding aside on a desk and back,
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
other way a row like this is dressed now, is on the banned list in DESIGN.md.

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
them, `rotate` over the same 200ms. On a desk the column scrolls on with them as they
open, and on a phone the page does, keeping them clear of the bar of views. Folded, the
rows stay in the page out of sight and out of reach, which is what lets
them fold away rather than vanish. Each choice in it, the paper, which way up, the map,
the words and the ink, has one pill for its track, slid to the one chosen as the export's
switch's is, its word in `ink` wherever it has got to and the rest `neutral-600`.

What the cover alone leaves out, on a desk: the days and what the file includes, and the
map's size in the page setup. The export's switch turned to the cover, they slide out to
the left, the side its pill sets off from, by their own width and 24px, as their room
closes up under them, the gap over the map's row with it, so what is under them comes up
into their place rather than jumping there; turned back to the full trip, they come back
in from the left as their room opens. `translate` and the grid row they stand in going
from `1fr` to `0fr`, over the pill's 250ms on its curve, so the switch and what it
changes move as one, and turned back on the way, from wherever they have got to. Cut to
their room, but for a focus ring's reach, and at the column's edge as they go. Set aside,
they stay in the page out of sight and out of reach, as the page setup's rows do folded.
The sheets are drawn for the choice once all of it is still, the pill's 250ms on: laying
them out holds the page up for as long as 90ms, and drawn as the switch was pressed it
held up the start of the slide, and in Safari lost the first part of it. Turned back on
the way, the sheets are left as they were. A phone's export has no such switch.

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

The trip's menu on a desk, turning to a page, **Share**, or **Add to Home Screen** on an
iPad, and back: the panel grows from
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

The trip's menu on a phone, turning to **Edit trip**, **Share trip** or **Add to Home
Screen** and back, slides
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
views under it, the export's switch and what it sets aside, its
page setup and a phone's switches, the export's days and a desk's toggles, which do not sink either, a leg's ways on a desk, a calendar's months, the trip's menu turning to a page, a panel under a control, a question, a stop and the offers that go with it, a note's field, a day added to the strip, a warning or an error, a city's dot and everything in the search are instant too, and the empty field's words stay on
the first of them rather than turning over. The spinner still turns, since it is what
says the search is waiting, and so does the export's, for the same reason; the export's
bar steps rather than slides.
