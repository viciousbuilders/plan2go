# Layout on a desk

Part of [DESIGN.md](../../DESIGN.md): the planner from 1024px up. Below that, see
[Layout on a phone](layout-phone.md).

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
