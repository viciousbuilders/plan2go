---
name: verify
description: How to build, launch and drive plan2go in a real browser to observe a change at its surface. Use when verifying a change in the trip editor, the search field, or the front door.
---

# Verifying plan2go at the surface

## Launch

```
pnpm dev -p <port>          # from plan2go/, reads .env (Neon DB + Google keys)
```

Ready in about two seconds. Any port works for the app, but the Maps browser key is
referrer restricted, so on a port other than the one allowed in the Google Cloud
console the map panel says "The map is not switched on for this address" and the
Next dev overlay shows two issues. The search field, the day list and every server
route still work, so that is fine for anything that is not the map itself.

## Driver

Playwright is not a project dependency. Install it in the scratchpad, not here, and
launch the installed Google Chrome so the version of the cached Chromium does not
matter:

```js
const { chromium } = require("playwright");
const browser = await chromium.launch({ channel: "chrome", headless: true });
```

## Getting a trip

Every dev run writes to the one shared Neon database, so open a fresh trip rather than
touching one that exists. Front door at `/`:

1. `#cityPlaceId` is a Google backed search over cities anywhere; fill it, wait for
   `[role="listbox"][aria-label="City"] [role="option"]` and click one.
   Focused while empty, it offers eight cities from around the world instead, as
   `[role="listbox"][aria-label="Suggested cities"]` under a "Suggested cities"
   heading, asked once per page from `/api/places/cities/world` as the pointer comes
   onto the field or the panel opens; picking one fills the field and the hidden
   `cityPlaceId` as a searched city does. The panel shows five cities and part of
   a sixth (less on a short window); the rest scroll inside its `.scroll-line`
   box, under a heading that stays put, and the arrow keys scroll the row they
   pick out into sight. A row is picked out by the pointer moving over it, not
   by it arriving, so scrolling under a still pointer does not steal the keys'.
2. Dates are prefilled. Click `button[type="submit"]`.

It lands on `/t/<slug>/edit/<key>`. The key in the URL is the whole of the edit
authority, there is no cookie. `/t/<slug>` on its own is the read only share view and
has no search field.

It lands first on `?new`, which the planner takes straight back off the address, and
says to keep the link before anything else: `getByRole("dialog", { name: "Save your
editing link" })`, over the whole page at layer 60 with the focus on its card. Press
`Done` (or Escape) before driving the planner. The edit link loaded on its own never
shows it; add `?new` to the address to see it again, by a full load or, as the front
page arrives, by Next's own navigation, `window.next.router.push(url)` from the read
only page. Only the second puts it in the document before the planner, which is what
its layer is for.

Every trip opened this way is a row in development's database, the one `.env` names,
not the live site's. Delete them when done with
`db.trip.deleteMany({ where: { slug: { in: [...] } } })`, which cascades.

The page is drawn as it was on 30 September 2026 (commit 88a0335, the Vercel preview
the user pointed to on 1 December): two columns, 300px at least or the window's width
where there is less, which split when there is room for both and stack when there is
not (auto-fit, no breakpoint). On the left the lockup, the headline "Plan the trip, map
each day, share it." (each of its three phrases held together by no-break spaces, so
match it by text with those or by role) and "A day-by-day trip planner: add cities and
places, see real travel times, and share the itinerary as a link or PDF."; on the right
the form's card (`paper-sunken`, a hairline, 22px corners), its city field labelled
"City", and under it the way with AI. Since 16 December 2026 the words are written for
search as well. They live in `front-words.ts`, and `opengraph-image.tsx` draws the picture
a pasted link unfolds into from them when the site is built, so the two always say the
same; it is served at `/opengraph-image-pwu6ef`, and a production head names it on the
live origin, so fetch that path from localhost to see a local build's. The columns are
aligned along their tops. Under the pair, past a hairline, is
"What plan2go does" (`what-it-does.tsx`, an `h2` with six `h3` lines, each with a glyph
on a `terracotta-200` disc), in the pair's own two columns, so each line stands under
the column over it and they stack where the pair does. From 1024px wide the pair is the
first screen on its own, centred in the window, as far under it as over it (324px each
at 1920 by 1080), and the section's hairline starts 56px under the window's foot, so
it is seen only once the page is scrolled. Measure that from the grid's two children,
not the grid, whose own box runs to the foot. A window too short to centre the pair,
as 1280 by 500, keeps it 48px from the top, as before. Narrower, the section follows
the pair straight on, its heading coming in at a tablet's first screen. From 1024px the
section's heading and six lines wait at opacity 0
(`.reveal-on-scroll[data-reveal="waiting"]`, `reveal-on-scroll.tsx`) until a tenth of
the window is scrolled into them, then each fades in rising 16px over 600ms, 60ms after
the one before, and stays: scroll there and wait a second before reading or
screenshotting them, or slow the timeline over CDP to watch. They are never held back
under 1024px, with reduced motion, in print, without the script, or on a page opened
at `#what-it-does`. "Made with
♥ by viciousbuilders" is centred in a `paper-sunken` band at the foot, the heart and the
linked name in `terracotta-700`.
Baloo 2 sets the headline, the section's heading, the button, the dialog's heading and
the open calendar's months and days (the dates field's "large" size, as the planner's
"inline" one); everything else is Be Vietnam Pro. Nothing goes sideways from 320px wide
up. Check a size by `scrollWidth` against `clientWidth`, with the calendar open as
well: it always opens under the dates and ends at least 16px over the window's foot, its
weeks drawn from 36px down to 28 to fit (`calendar-fit.ts`, the panel's `--week`), and
under that cut to the room (`--calendar-room`) with its weeks scrolling inside it. Launch
Chrome with `ignoreDefaultArgs: ["--hide-scrollbars"]` to see the scrollbar a page that
overflows is given, and what it moves.

The form's "Start planning" (20px bold) can be pressed once the dates are known.
Pressed without a city it comes back with "The city is missing. Choose where you are
going." in a `role="alert"` notice; while the trip is being made it says "Making the
trip", shut to a second press but not faded. To see that without writing a trip, hold
the POST whose headers carry `next-action` (`page.route`, never answered). Under the
card, in from its edges as far as its fields, is the "Or plan it with AI" row, an `h2`
of that name, then one button as wide as the fields, "Copy the message" (14px semibold,
40px tall, in `terracotta-200`; then "Copied" on sage for 1.6s, and a `role="status"`
says "Copied the message."), which copies "Help me connect plan2go so you can plan my
trip. Its MCP server is <address> and needs no sign-in. If you can add it yourself, add
it. If not, just give me short steps to add it as a custom connector in this app's
settings. Once it's connected, ask me where I'm going and when." The message is not on
the page. Where the clipboard is refused it appears in a box under the button,
selected, over "Could not reach the clipboard. The text is selected, copy it from
there."; to see that, replace `navigator.clipboard` with one whose `writeText` rejects,
in an init script. Under it all, "Paste it into your AI chat, then describe the trip you
want. Or set it up manually.", whose "set it up manually" button opens a native modal
`dialog` named "Set it up manually". The page itself has no Add to Claude: the user
wants it in the dialog alone (8 December 2026). Tab goes city, dates, Start planning,
Copy the message, set it up manually, then the credit, every stop ringed 2px in
`terracotta`. The city field opens
its suggestions as it takes the focus; its rows and the box that scrolls them are out of
the Tab order (the arrow keys pick, read out through `aria-activedescendant`), so Tab
goes from the field to the dates and the list closes behind it. The dialog
is one card (744px at most, 22px
corners, a hairline, `paper-raised`): its 24px heading and a Close button, which has the
focus as it opens, then a `role="group"` named "Your AI app" of `aria-pressed` pills in
one row on a desk from a 792px window up (Claude, ChatGPT, Claude Code, Codex, Grok
Build, VS Code, Other apps; the chosen one in `terracotta-200`), then the chosen app's
steps, 14px, each app's ending "Then ask <app> in your own words to create the trip for
you." (14px and 400, as the steps are, after a 14px sage chat mark; heavier, the user
found it too large) and its notes and "Read more in <guide>." at 13px. Name Claude with `exact:
true`, since "Claude" also matches "Claude Code". Every app's steps are drawn in one
grid cell, the ones not chosen `invisible` and `inert`, so the dialog keeps one height,
Claude's, 744 by 548 at 1280 by 900; read the hidden ones by `textContent`, since their
`innerText` is empty. On a desk and a phone, choosing another app slides the steps across for
250ms, by `element.animate` on the steps' divs (no animation names: find them with
`getAnimations()` on the steps' box's children), two apps' steps visible until it
ends, so wait that long before reading which are shown. A second app chosen within
the 250ms carries the sliding steps on from where they stand. Claude's are two steps. The first is "Open Claude's form with
plan2go filled in, select Confirm and add, then Connect:" over its "Add to Claude" link
(added from the link, Claude leaves it unconnected until Connect), which
opens
`https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=plan2go&connectorUrl=<address, percent-encoded>`
in a new tab (Claude's own Add custom connector form on its last screen, filled in; it
needs a Claude sign-in, so a script stops at the href), or the way by hand with the
address to copy and "Select Continue, set Name to plan2go, then select Add." (by hand,
Claude names it after the domain, "Vietbrosinaus MCP" on the live site). The second
turns it on in a chat: "In a chat, select +, then Plugins, then Connectors, and turn
plan2go on." Its first note is "To stop Claude asking each time, open plan2go
in Plugins, then Permissions, and allow its tools."
ChatGPT's are four steps from its Plugins page, open to every
plan, the last "Install the plugin. In a new chat, type @ and choose plan2go.", and a
note that on Business, Enterprise and Edu plans an admin decides who can add it. Grok
Build is the app called Cursor until
November 2026, and its steps are still `?client=cursor`. Each code box has a round Copy
button named for what it copies ("Copy the address", "Copy the Claude Code command",
"Copy the Codex command", "Copy the Grok Build settings", "Copy the command"), and Grok
Build and VS Code have links named "Add to Grok Build" and "Add to VS Code", whose
`cursor://` and `vscode:` hrefs carry the address in their settings and open no tab. Choosing an app writes `?client=<id>` into the address,
and a page opened with one opens the steps on that app. Escape, Close or a press on the
dimmed page closes it, and the page behind does not scroll while it is up. Under 640px
it is a sheet up from the foot of the window, the apps one row that scrolls sideways.
Grant `clipboard-read` and `clipboard-write` to read back what was copied. The address
is the browser's own origin plus `/api/mcp`, so a dev run shows
`http://localhost:3000/api/mcp`. The built HTML carries the live site's address
instead: load the page with `javaScriptEnabled: false` to see how that one wraps. Wait
for `load`, not `networkidle`: the dev server keeps a connection open, so the network
never goes quiet.

## The search field

The bar is `.place-search .search-bar`; its field is `input[aria-keyshortcuts="/"]`,
which has no placeholder attribute (the empty field's words are an overlay,
`.search-words`). The bar carries `data-active` while it is in use. Nothing covers
the page then: a press outside closes the search and still lands, a drag on the map
moves it in the same press, and the day list scrolls with the search open. Reached by
Tab the field opens nothing until something is typed or the down arrow is pressed;
clicked, focused by "/" or by Find a
place, it opens as before, so a script that wants the panel clicks or presses Down.
Both panels are `.search-panel` inside
`.search-bar`, mounted only while open, so wait for them to exist. Both drop open over
260ms (`.search-panel-arriving`) and are still in the page, inert, for 260ms after they
close (`.search-panel-leaving`), so wait for one to go rather than counting it gone at
once; the place panel goes at once when a place chosen opens its sheet or an end is set;
a row is `.search-row`, with `data-active` on the one picked out. The place panel sits
in `.search-under` under the quick search row, and is mounted only while it has a
list, a sentence or an error to show, so the chips can be there without it. The place
list is the element the field's `aria-controls` names, a `[role="listbox"]` labelled
"Popular in <city>" or "Places that match"; the city panel is
`[role="dialog"][aria-label^="The city"]`, opened by `.search-pill`, with its own
field inside it, and hangs straight under the bar. Before anything is typed a sideways
row of quick search chips, one per kind of place, stands between the bar and the place
panel, outside the panel, as `.search-under .search-kinds`, and it goes once two
letters are typed; take one with `getByRole("button", { name: "Park", exact: true })`,
since rows named for a park match a looser selector. A chip is a toggle
(`aria-pressed`): pressed, the list's `aria-label` becomes "Parks in <city>" once
`/api/places/nearby?kind=park` answers, and pressed again it is "Popular in <city>".
Round arrows labelled "Scroll back through the quick searches" and "Scroll on through
the quick searches" are there only while there is more of the row that way. A
`MutationObserver` on `.place-search`, installed before the click, gives a
timestamped transcript of everything the panels say, which is the evidence for
anything about loading states.

Routes worth intercepting with `page.route`: `**/api/places/nearby**` (the city's
best known, asked once per city, and with `kind=` the best known of a kind, asked once
per kind and city), `**/api/places/search**` (typed search, 150 ms debounce, two
letter minimum, each answer kept so words typed again are not asked again) and `**/api/places/preview**` (the look at a
chosen place, which needs the edit key). Delay `nearby` to hold its waiting line still
for a screenshot.

## Adding a place

Choosing from the search list does not add. It looks the place up (`/api/places/preview`),
pins it on the map as `.trip-map-candidate`, pans there, and opens the sheet
`section[role="dialog"][aria-label="<place name>"]` with `button:has-text("Add to Day N")`
at the top. Pressing that adds the stop and the sheet slides away. Every row ends in a
plus, `button[aria-label="Add <name> to Day N"]` titled `Add to Day N`, which adds
straight away without the look. Once the place is on the day it is a disabled tick,
labelled `<name> is on Day N` and titled `On Day N`. An empty day offers
`button:has-text("Find a place")`, which focuses the search field; a reader without the
edit key gets no such button.

Either way the card and the tick are there at once, before anything is saved (docs/design/saving.md,
"Shown before it is saved"). The leg to it says "Working out how to get there" and its
times are missing until the page drawn from the save arrives; wait for those words to go
before reading times, and for `[aria-busy="true"]` to go from the list before reloading.
A desk's list scrolls to the new card, so a card measured before an add has moved.

## Changes shown before they are saved

Every save goes through one line, `src/features/day-planner/unsaved/saves.ts`, one at a
time. What the page draws is `shownDays` in `shown-days.ts`: the server's days with the
unsaved changes made to them.

- See a refusal by holding or aborting the POST whose headers carry `next-action`
  (`page.route`), which is the connection lost. For the server's own sentences, spend the
  save budget of an address of your own: send `x-forwarded-for` from the context and set
  that address's `trip-save` row in `RateLimit` to 60. Without the header every local
  browser shares one budget, the user's own dev tab included.
- A refusal is said where it was asked for if that can be seen, and otherwise in the
  corner, `[role="alert"].fixed`. The answer comes so fast for a spent budget that a
  sheet just closed is still sliding out.
- The best check there is: a few dozen random adds, drags, moves to another day, removals,
  stays, ways, leaving times, ends and notes with no waiting between them, then compare
  every day on the screen with a fresh load of the same trip. Run it again with one save in
  five aborted. `shown-days.test.ts` does the same without a browser, against the real
  services: raise its count of seeds after any change to what is drawn as certain.
- Nothing is disabled while it is saved, so a script waits for `[aria-busy="true"]` to go
  from the list, never for a control to come back. Only public transport and what is after
  it goes faint (`opacity-55`) when a time moves; walks and drives are exact at once.
- A picker writes when it closes: press somewhere else, and not near a marker, since
  pointing at one scrolls the list to its card. It writes after that press's mouse up.
- A double press on a cross is told by the click's `detail`, so send the second with
  `clickCount: 2`, as `mouse.dblclick` does; two plain clicks are two removals.
- A phone's stay stepper is saved 700ms after its last press, as one change.
- A page is drawn after its action has answered, in the same reply, and a second action
  sent before it is drawn keeps it from being drawn at all. That is why the line waits.

## Gotchas

- After Escape the field keeps focus, so clicking it again fires no focus event and the
  panel does not reopen. Blur first (click the map) before refocusing in a script.
- Keyboard checks on a desk: every panel that closes on a press outside it
  (`useOutsidePress`) closes as the focus leaves it too, but not for focus going into a
  modal question (`aria-modal="true"`) asked from it, as Delete trip asks from the menu.
  The modal ones (the questions, Export, the photo viewer) go round with Tab
  (`keepTabInside`). A picker's column is one stop, on its `data-chosen` row; the arrow
  keys pick. Walk a page by pressing Tab from a fresh load and logging
  `document.activeElement` with its computed outline: in the planner the city pill and
  the search come first (the search's block is before the map's section in the page, on
  layer 50 on a desk), then the map's six (Google's logo link, Terms and Report a map
  error, then our Full screen, Zoom in and Zoom out), then the day's list. The map's own
  keys are off (`keyboardShortcuts: false`), so it has no "Keyboard shortcuts" button and
  the map itself is not a stop.
- Choosing a place closes the panel and opens the sheet; the field is cleared. Refocus
  it to see the list again.

## Legs and drag

- Playwright's `dragTo` does not fire the HTML5 drop here. Dispatch `dragstart` on the
  card, `dragover` and `drop` on the target, `dragend` on the card, all with one
  `DataTransfer` handle from `page.evaluateHandle(() => new DataTransfer())`.
- A real mouse drag works too, and is the one to use when the drop takes the dragged
  card off the page, as a stop let go on another day's tab does: `mouse.down()` on the
  card, `mouse.move` in a dozen steps 40ms apart, a pause over the target, `mouse.up()`.
  Chrome then sends `dragend` to the card that is no longer there, as it does for a
  person. A dispatched `dragend` goes to whatever card a locator finds in that place
  afterwards, which hid a drag that never ended: the card taking the moved stop's place
  stayed faded until a reload.
- A drop reorders on screen at once and the next card can be dragged straight after it.
  Legs with new ends say "Working out how to get there" and the times past them are the
  old ones at `opacity-55`; wait for both to go before reading times. No day is ever
  faded whole, two days swapped included: they are timed for their new dates at once,
  their public transport at `opacity-55` until it is asked about again.
- `button:has-text("Change")` index 0 is not a leg. Legs start at index 1.
- A day is swapped by dragging its tab onto another, with pointer events rather than
  the browser's drag, so Playwright's mouse works: `mouse.down()` on the tab, moves
  along the strip past 6px, `mouse.up()` over the other tab. A finger holds 450ms
  first; drive it with CDP `Input.dispatchTouchEvent` (touchStart, wait, touchMove
  steps, touchEnd) in a context with `hasTouch`. A finger that moves at once scrolls
  the strip instead. Tabs are `[role="tablist"][aria-label="Days of this trip"]
  [role="tab"]`, and their `.sr-only` text names each day's city and stops. Empty
  days in one city read the same, so tell them apart by `id="day-tab-<dayId>"`. The
  two are swapped before the server has it, and the next day can be dragged at once,
  as can a stop on either; hold the `next-action` POST and answer it 500 to see them
  go back and the strip say why.
- The trip's name on a desk is saved as its field is left or Enter is pressed, before
  the server has it; two names given one after another both go, in order. An empty one
  says "Give the trip a name." under the field and sends nothing.
- On a phone a stop is reordered or sent to another day by holding its card and
  carrying it onto another card or onto a day in the strip, driven the same way: CDP
  touchStart on the card, 600ms, touchMove steps, touchEnd (a mouse lifts it after
  6px, as a day). The phone's cards are `[data-stop-at]` (the desk's hidden ones are
  `[data-stop-index]`). While one is held its picture is `body > div.fixed.z-50`, its
  own card has its words at opacity 0, every other card has a dashed outline (the one
  under the finger in terracotta), and the other days carry `data-day-drop`. The move
  is written once "Working out how to get there" goes. Let go over its own place, or over
  the strip but not a day, nothing moves. A reader has nothing to hold. Mind where a
  drag ends: a short day puts the strip within 150px of its first card.
- Under the open day, `button:has-text("Reset this day")` (only on a day with something
  to reset) and `button:has-text("Delete this day")` each open a
  `[role="dialog"][aria-modal="true"]` named for the day ("Reset Day 2", "Delete Day 2",
  or "Day 1 cannot be deleted" on a trip's only day); answer with
  `[role="dialog"] button:has-text("Reset day")` or `("Delete day")`. The day is
  started over or gone as the question is answered, before the server has it, so wait
  for `[aria-busy="true"]` to go, not for a word, before reloading. Hold the
  `next-action` POST and answer it 500 to see the day come back and the corner say
  "Day 2 was not reset" or "Day 2 was not deleted"; add a stop to that day through the
  MCP route while it is held to see it refused as "Stops were put on this day since".
- Delete trip, in the trip's menu, goes to the front page as its question is answered,
  before the server has it. Answer its POST 500 and it is sent again 2s later, then 5,
  15, 30 and every 60, with the page left where it is; closing the page meanwhile asks
  first.
- Every leg with a route links to Google Maps in the mode the leg uses: on a desk,
  "Google Maps" at the right end of the leg's line, named by its title "Google Maps
  directions"; on a phone, "Live times in Google Maps" in the leg's sheet. Rides are no
  longer listed on screen; they still go to the PDF behind the "Travel" switch ("Travel
  between stops" on a phone).

## The pane's width

- On a desktop the list pane can be resized from `button[title="Drag to resize"]`, the
  grip astride its left edge. Drag it, press ArrowLeft/ArrowRight with it focused, or
  double click it to go back to the laid out width. The width is `--pane` on `main`
  and is kept in `localStorage` under `plan2go.pane` (a reset removes it); the pane
  never goes under 400px and the map keeps 480px.

## The dates field

- The pill is `button[aria-haspopup="dialog"]`; its calendar is
  `[role="dialog"][aria-label="Choose the dates"]`. Name the dialog: in dev the Next
  error overlay for the map key is a dialog too, and a bare `[role="dialog"]` hits both.
- Days are `button[data-date="YYYY-MM-DD"]`. The heading `p[aria-live]` reads "Choose
  the first day" or "Now choose the last day". The first click sets the start and the
  field's Last day follows the pointer; the second click commits.
- In the trip header the Save dates footer only appears once the range differs from
  the saved one, and saving puts the panel away at once, the days the dates take off
  going with it, stops and all, before the server answers. Hold the `next-action` POST
  to see that; answer it 500, or add a stop to a day being taken off through the MCP
  route meanwhile, to see the days come back and the corner say "The trip's dates
  were not changed". A phone's Save trip does the same. The field on the name's row
  shows the dates drawn while the calendar is up, and the trip's own the rest of the
  time. Enter on the day just clicked to end the range saves the same way,
  or with nothing changed puts the panel away; on the starter page it puts the
  calendar away with the dates kept. Enter anywhere else on a day presses it.
- A phone's Edit trip: Save trip is `disabled` until the name (trimmed) or the dates
  differ from the trip's. Enter in its name field with nothing changed puts the sheet
  away.
- Under 640px wide, or under 480px tall as a phone held sideways is, the front door's
  calendar is a sheet fixed to the foot of the window, at most 480px wide, one month
  at a time, put at the root of the document rather than in the form, over the page
  dimmed. Too short for its month it scrolls inside itself, the line with the steps
  held at its top. Pressing the dimmed page or Escape puts it away. Same dialog name
  and day buttons; step months with `button[aria-label^="Go to"]`.

## What stays in the page while it goes

- The panels under a control drop open over 260ms (`.drop-panel-arriving`) and stay
  in the page, inert, for 260ms after they close (`.drop-panel-leaving`), as the
  search's panels do, at every width: the trip's menu (`.trip-menu-panel`), a calendar
  (`[role="dialog"][aria-label^="Choose the"]`), the time columns
  (`[aria-label="When the day leaves"]`, `[aria-label^="Time at"]`) and the front door's
  city list. Wait for one to go rather than counting it gone at once. Below 1024px the
  menu is a sheet instead, and so is the front door's calendar below 640px wide or
  480px tall.
- A question (Delete trip, Delete day, Reset day, `[role="dialog"][aria-modal="true"]`)
  stays, inert, for 160ms after it is answered or put away. Below 1024px it is a sheet
  up from the foot of the window (`phone-sheet-in` and `phone-sheet-out`).
- A stop taken off a day, and a warning or an error that goes, stays in the list as an
  `[inert]` box folding to nothing for 200ms; a stop added unfolds over 200ms. These run
  on the browser's own animations (`src/ui/fold.tsx`), so the hidden layout's copy folds
  too. Every row is wrapped in two divs, so find a desk's cards by
  `[data-stop-list] [data-stop-index]`, and skip the ones inside `[inert]`.
- To watch any of these, slow the page's timeline over CDP before pressing:
  `Animation.enable`, then `Animation.setPlaybackRate` at 0.1. It slows the stylesheet's
  animations and the browser's own alike.

## A place, opened

- `button[title="Place details"]` on a card, or `.trip-map-stop` on the map, opens
  `section[role="dialog"][aria-label="<place name>"]`. It reads "Looking up X." until
  `/api/places/card` answers; pictures come from `/api/places/photo`.
- A second dev server cannot start while one is running for this project. Drive the
  running one, or `pnpm build && npx next start -p <port>` for a production copy.
- After `pnpm db:migrate` a dev server started earlier still holds the old Prisma client
  and answers 502 on anything using a new table. Restart it.

## A trip's link, pasted in a message

What Discord, Slack and the rest unfold a trip's link into comes from the head of
`/t/[slug]` and `/t/[slug]/edit/[key]` (`tripMetadata` in `trip-lookup.ts`) and from
`/api/share-image`. Read the head as one of them does, with a bot's User-Agent: Next may
stream metadata into the body for a browser, but waits and writes it in the head for a
bot (in development both got it in the head, 2026-12-09):
`curl -A 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)'`.
Expect `description` and `og:description` as the sentence ("4 days in Paris, 15 to 19
November"), `og:image` at `/api/share-image?slug=..&v=..` with 1200, 630, its alt, and
`twitter:card` `summary_large_image`. The edit link gives the same head, and its key is
never in the picture's address. A wrong key gets the head a missing trip gets, plan2go and
the site's general sentence with no picture: check that too.

`metadataBase` is the live site, so locally `og:image` points at production. Fetch the
path from `localhost:3000` instead. Only the current `v` is answered with
`public, max-age=86400, s-maxage=86400`; any other, or none, is `no-store`.

The database `.env` names is not the one the live site reads (2026-12-09: a live trip's
slug was a 404 locally), so test with a local trip or a throwaway one, and delete it after.
To see names, cities and dates no local trip has (a long name, Vietnamese, many cities,
a trip across New Year), draw the card from a scratch vitest config outside the repo:
`root` the repo, `esbuild: { jsx: "automatic" }`, and aliases for `@` to `src`, `next/og`
to `node_modules/next/dist/server/og/image-response.js` and `react/jsx-runtime` to the
repo's own. Build a `Trip`, pass `sharePreview(trip)` to `<ShareCard>`, render it with
`new ImageResponse(..., { ...SHARE_IMAGE_SIZE, fonts: SHARE_CARD_FONTS })`, and write the
PNG out. A name that runs off the right edge rather than wrapping means the column lost
its fixed width.
