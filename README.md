<div align="center">

<img src="logo/logo-text.png" alt="plan2go" width="320">

[![Live site](https://img.shields.io/badge/live-plan2go.vietbrosinaus.com-c67139?style=flat-square)](https://plan2go.vietbrosinaus.com)
![Node.js 24](https://img.shields.io/badge/node-24.x-417e38?style=flat-square&logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-201e1d?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Postgres on Neon](https://img.shields.io/badge/Postgres-Neon-00a37a?style=flat-square&logo=postgresql&logoColor=white)

Plan a multi-day trip on a map, see real travel times between the places, and share the days as a link or a PDF. No account needed, and an AI assistant can plan it with you.

[Overview](#overview) • [Getting started](#getting-started) • [Configuration](#configuration) • [Deploy](#deploy-to-vercel) • [Plan with AI](#plan-with-an-ai-assistant) • [Project layout](#project-layout) • [Troubleshooting](#troubleshooting)

<img src="https://plan2go.vietbrosinaus.com/opengraph-image-pwu6ef" alt="The plan2go mascot, a map pin with a backpack, waving beside the words Plan the trip, map each day, share it." width="640">

</div>

## Overview

plan2go is for planning a holiday in a city you have never been to and cannot judge distances in. Add the cities and how many days you spend in each, put places into each day, and the planner works out when you arrive, how long the travel takes, and whether everything fits before the places close. When the days work, hand them to the people travelling with you as a read-only link or a PDF.

### Features

- **A city and dates first.** The front page takes the city and the trip's first and last day, then opens a trip with a day for each. Before anything is typed, the city field suggests cities from around the world. Days can be moved to other cities from inside the trip.
- **Places from search.** Search a city's places or use a quick search such as parks or museums, and look at a place's photos, rating and reviews before adding it.
- **Real travel times.** Every leg is timed by Google Routes, by car, public transport or on foot, with public transport looked up for the time the day reaches it.
- **Conflicts named with their numbers.** "Fish Market closes at 16:00 and you arrive at 16:30", rather than a warning icon.
- **Days you can rearrange.** Drag stops into a new order or onto another day, drag a whole day onto another to swap the two, reset a day or delete it, set the time at each place and when the day leaves, add notes, move a day to another city, and start or end a day at a hotel, station or airport.
- **The trip's own clock.** Times are kept in the trip's time zone, across midnight and daylight saving changes.
- **Keeping the editing link.** A new trip opens by asking to keep its editing link, the only way back to changing it: copy it, have plan2go email it to you, or bookmark it.
- **On the Home Screen.** A trip can be put on a phone's Home Screen, where its icon opens it full screen like an app, at the link it was added from. The trip's menu says how on an iPhone, where only Safari's Share menu can add a page, and calls up Chrome's own install on Android.
- **Sharing.** A read-only link for everyone going, and a PDF with a cover page, a route map for each day, the travel between stops and pages for notes, on A4 or A5, in colour or black and white.
- **Planning with an AI assistant.** An MCP server lets an assistant open a trip, find places, rework the days and read back every time and conflict, from any app that can connect to one. See [Plan with an AI assistant](#plan-with-an-ai-assistant).
- **Changes as they happen.** A trip open in the planner or on its read-only link shows changes made somewhere else within seconds: in another window, by someone else holding the link, or by an AI assistant working on it.
- **Planning without a connection.** A change made with the connection down stays on the screen and is saved once the connection is back, even if the tab is reloaded meanwhile, and the corner says it is waiting.

> [!IMPORTANT]
> There are no accounts. A trip has two links: `/t/<slug>` reads it, and `/t/<slug>/edit/<key>` changes it. Only a hash of the key is stored and nothing is kept in cookies, so a lost editing link cannot be recovered.

### How it works

```mermaid
flowchart LR
  B["Browser"] -- "pages, server actions" --> A["Next.js on Vercel"]
  M["AI assistant<br/>in any MCP client"] -- "MCP, /api/mcp" --> A
  B -- "map, browser key" --> J["Maps JavaScript API"]
  A -- "Prisma, Neon driver" --> D[("Neon Postgres<br/>trips, caches, rate limits")]
  A -- "server key" --> G["Places API (New)<br/>Routes API<br/>Time Zone API<br/>Maps Static API"]
  A -- "puppeteer-core" --> C["Chromium<br/>PDF export"]
```

Every Google call the server pays for goes through the app's own route handlers, is rate limited per IP address, and is cached in Postgres under the inputs that decide its answer, except photos and map pictures, which are passed on and never stored. Those are paid for every time, so each is counted over the day: 100 photos and 150 drawn maps for one address. The live map is not one of those calls: it loads in the browser, with a key of its own. The time engine that works out each day is plain TypeScript in `src/core`. The PDF is the page's print stylesheet, rendered by a Chromium running inside the function. The MCP server is one more route handler, calling the same server code as the pages. Every change to a trip counts up its revision, and an open trip page asks `/api/trip-revision` for that one number every few seconds while somebody is at it, drawing itself again only when it has moved.

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 24. The Neon driver uses Node's own WebSocket.
- [pnpm](https://pnpm.io) 10. `corepack enable` provides the version pinned in `package.json`.
- A [Neon](https://neon.tech) Postgres database.
- A [Google Cloud](https://console.cloud.google.com) project with billing enabled and the APIs under [Google Maps Platform](#google-maps-platform).

### Run it locally

```bash
git clone https://github.com/DoTRung1023/plan2go.git
cd plan2go
corepack enable
pnpm install    # also runs prisma generate
git config core.hooksPath .claude/git-hooks    # turns on the commit check for Markdown line limits
```

Create `.env` with the variables under [Configuration](#configuration), then create the tables and start the app:

```bash
pnpm db:deploy
pnpm dev
```

Open http://localhost:3000, add a city, and press **Start planning**.

> [!NOTE]
> A database set up before there were migrations, with `pnpm db:push`, is taken over by `pnpm db:deploy` if it matches `prisma/schema.prisma`. If it does not, nothing in it is changed and the differences are listed.

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the development server on port 3000 |
| `pnpm build` | Builds for production |
| `pnpm vercel-build` | What Vercel runs: the build, then `pnpm db:deploy` on a production deployment |
| `pnpm start` | Serves the production build |
| `pnpm typecheck` | Runs `tsc --noEmit` |
| `pnpm lint` | Runs ESLint and fails on any warning |
| `pnpm test` | Runs the Vitest suite once; it needs no database |
| `pnpm test:watch` | Runs Vitest in watch mode |
| `pnpm db:generate` | Generates the Prisma client into `src/server/generated/prisma`, as `pnpm install` does |
| `pnpm db:migrate --name what-changed` | Makes a change to `prisma/schema.prisma` into a migration, applies it to the database `.env` names, then generates the client again |
| `pnpm db:deploy` | Applies the migrations a database does not have yet, then checks it matches the schema |

## Configuration

One `.env` file at the project root serves both Next.js and the Prisma CLI, which `prisma.config.ts` loads it for. A variable already set where a command runs, by Vercel or on the command line, is used before the one in the file.

```dotenv
# Neon: the pooled connection string, whose host ends in -pooler
DATABASE_URL="postgresql://..."
# Neon: the direct connection string, for migrations
DIRECT_URL="postgresql://..."
# Google: server side only
GOOGLE_MAPS_API_KEY="..."
# Google: sent to the browser on purpose, for the map
NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY="..."
# Optional: a Chrome or Chromium for the PDF export in development
# PDF_CHROME_PATH="/usr/bin/chromium"
# On the live site: lets Vercel, and nobody else, start the daily clean-up
# CRON_SECRET="..."
# Optional, on the live site: a Discord webhook to be told on when something fails
# ALERT_WEBHOOK_URL="https://discord.com/api/webhooks/..."
# Optional: Resend, for plan2go to email a new trip's editing link to whoever asks
# RESEND_API_KEY="re_..."
# EMAIL_FROM="plan2go <links@your-domain>"
```

| Variable | Required | Used for |
| --- | --- | --- |
| `DATABASE_URL` | Yes | The pooled connection the app uses at run time. |
| `DIRECT_URL` | Yes | The direct connection migrations need: `pnpm db:migrate`, `pnpm db:deploy` and every production build. |
| `GOOGLE_MAPS_API_KEY` | Yes, to open trips | Place search, travel times, time zones and the PDF's day maps. Without it no trip can be opened, and trips that exist are timed with straight line estimates. |
| `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` | For the map | The map in the planner. Without it the map says it is not switched on. |
| `PDF_CHROME_PATH` | No | The browser the PDF export prints with in development. Unset, it is the Chrome in `/Applications` on a Mac and the packed Chromium on Linux. |
| `CRON_SECRET` | On the live site | The daily clean-up, which deletes stored answers past their time. Any long random string of letters and numbers; `openssl rand -hex 32` makes one. Without it nothing is ever deleted, and the privacy page says it is. |
| `ALERT_WEBHOOK_URL` | No | A Discord channel's webhook, told once an hour about anything that is failing: exports, Google lookups, the clean-up, or an error nothing caught. Without it a failure is only in the function log. |
| `RESEND_API_KEY` | No | A [Resend](https://resend.com) key with sending access, for plan2go to email a new trip's editing link to an address typed for it. Without it, or without `EMAIL_FROM`, "Email it to yourself" opens the reader's own mail app instead. See [Emailing the editing link](#emailing-the-editing-link). |
| `EMAIL_FROM` | With `RESEND_API_KEY` | Who that email is from, as `plan2go <links@your-domain>`, on a domain verified in Resend. |

### Google Maps Platform

Enable the five APIs below in your Google Cloud project, then create two API keys:

| Key | Restrict it to |
| --- | --- |
| `GOOGLE_MAPS_API_KEY` | Places API (New), Routes API, Time Zone API and Maps Static API |
| `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` | Maps JavaScript API, from your own websites: `http://localhost:3000/*` and your production domain |

Allow whole sites for the browser key, not single pages of one. The map tells Google which site it is on and never which page, since an editing page's address is the editing link, so a key kept to certain pages is refused on all of them.

Then set a daily quota on each API, under Quotas in Google Maps Platform. The app limits what one address can ask for, and only a quota limits what everybody together can. Set at least 200 for photos (`GetPhotoMediaRequest`) and 300 for drawn maps, twice what one address may have. The app does not sign its drawn map requests, so on the Maps Static API set the row for unsigned requests too.

> [!CAUTION]
> Never give the server key a `NEXT_PUBLIC_` prefix. Next.js writes every `NEXT_PUBLIC_` variable into the browser bundle, where anyone can read it and spend on it.

## Deploy to Vercel

1. Import the repository in [Vercel](https://vercel.com). The framework, Node 24 and pnpm are picked up from the project, and `vercel.json` runs the functions in Sydney (`syd1`).
2. Add `DATABASE_URL`, `DIRECT_URL`, `GOOGLE_MAPS_API_KEY` and `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` for Production and Preview, and `CRON_SECRET`, with `ALERT_WEBHOOK_URL` if you want to be told and `RESEND_API_KEY` and `EMAIL_FROM` if plan2go is to email links, for Production.
3. Add the production domain to the browser key's websites in Google Cloud.
4. Deploy.

> [!IMPORTANT]
> A deployment keeps the variables it was built with, and the browser key is written into its bundle, so redeploy after changing one. A build reaches the database only to apply migrations, through `DIRECT_URL` on a production deployment, so a missing `DATABASE_URL` builds cleanly and then fails on the first trip page.

### Emailing the editing link

A new trip opens with a panel saying to keep its editing link. With Resend set up, "Email it to yourself" there takes an address and plan2go sends the link to it; without, it opens the reader's own mail app with the link written in.

1. Make a [Resend](https://resend.com) account, and add the domain the email is to come from under Domains. Put the records it gives into the domain's DNS, and wait for it to say Verified. Until then Resend only sends to the account's own address.
2. Make an API key with sending access only.
3. Add `RESEND_API_KEY` and `EMAIL_FROM` for Production in Vercel, `EMAIL_FROM` as `plan2go <links@your-domain>` on the verified domain, then redeploy.

The address is used for that one email and is not stored or logged by plan2go; Resend keeps a record of the email for 30 days, which `/privacy` says. One connection may send 5 an hour and one trip 3 a day, and Resend's free plan sends 100 a day and 3,000 a month. A refusal from Resend is reported to `ALERT_WEBHOOK_URL` as "Emailing an editing link failed", with no address in it.

> [!NOTE]
> The PDF export, `/api/export`, starts a Chromium inside the function and prints `/t/<slug>/print` from the same deployment. It is allowed 60 seconds and needs about 1 GB of memory, which a standard Vercel function has. That page opens only for the export, whose address for it is signed and good for a minute; opened by hand, it says the trip could not be found. A Preview deployment behind Vercel Authentication cannot export, because that browser is turned away like any other visitor.

### What runs on its own

- **Migrations.** Every production deployment applies the migrations the live database does not have yet, as [Changing the schema](#changing-the-schema) says.
- **The daily clean-up.** `vercel.json` has Vercel call `/api/cron/clean-up` once a day, around 03:00 in Adelaide, on the live site only. It deletes every stored answer past its time and every request count more than a day old. Trips are never touched. A new table that keeps something for a while has to be added to `src/server/clean-up/delete-expired.ts`.
- **The checks.** GitHub runs the type check, lint and tests on every push to `main` and every pull request, and Dependabot opens a pull request each week for packages with newer versions.
- **The security policy.** `next.config.ts` enforces the part that keeps other sites from framing these pages, and tries out the part that limits what a page may load: browsers block nothing and report to `/api/csp-report` what they would have. After a couple of quiet weeks, move `TRIED_OUT` in with `ENFORCED`.

`/privacy` says in plain words what is kept and for how long, so change it with any of these.

### Changing the schema

A schema change is a migration in `prisma/migrations`, committed with the code that needs it.

1. Change `prisma/schema.prisma`, then run `pnpm db:migrate --name what-changed`. It writes the migration's SQL, applies it to the database `.env` names and regenerates the client. Read the SQL before you commit it.
2. Deploy. Once a production deployment has built, `prisma/deploy.sh` applies every migration the live database does not have yet, then checks the database matches the schema. If either fails, so does the deployment, the one before keeps running, and the end of the build log says why. Preview deployments never apply a migration, since they may share the live database, so a preview fails wherever it uses what its branch's migration adds.

The deployment before keeps running against the changed database for the minute the new one takes to take over, so:

- **Adding** is one deployment. Give a new required field a `@default`, or saves in that minute fail.
- **Removing** is two. First make the field optional and mark it `@ignore`, or a model `@@ignore`, so nothing reads it. Delete it in a later deployment.
- **Renaming** changes no column. Rename the field everywhere the schema names it, indexes included, and keep its column with `@map("oldName")`, or a model's table with `@@map`.

Never run `prisma db push` on a database that has migrations. It changes the database without one, and the next `pnpm db:migrate` finds the database out of step with its migrations and offers to empty it. Never edit a migration once it has been applied anywhere. Write a new one.

## Plan with an AI assistant

Every deployment serves a [Model Context Protocol](https://modelcontextprotocol.io) server at `/api/mcp`, with nothing more to configure. An AI assistant connected to it can open a trip, find places, rework the days and read back every time and conflict, through the same server code as the planner, rate limited and cached the same way. It speaks the 2026-07-28 protocol and 2025 Streamable HTTP, without sessions and without a sign in. Nothing in it is written for one assistant in particular, so any app that can connect to an MCP server can use it. Under its form, the front page has an "Or plan it with AI" row: a "Copy the message" button, for a message to paste into an AI chat, which asks the AI to add plan2go itself if it can, as an agent that changes its own settings does, and otherwise for short steps to add it as a custom connector, since a chat app cannot add one from inside a chat; and a "set it up manually" link to a dialog with the steps for Claude, ChatGPT, Claude Code, Codex, Grok Build (Cursor until November 2026), VS Code and any other app, with Copy buttons and, for Claude, Grok Build and VS Code, a one-click link. Claude's opens its own Add custom connector form with plan2go's name and address filled in, using [Claude's install link](https://claude.com/docs/connectors/building/directory-vs-custom).

| Client | Connect it |
| --- | --- |
| An app that connects to remote MCP servers | Add a server with the URL `https://<your-domain>/api/mcp`, which some apps call a custom connector. If the app asks how to sign in, choose no authentication. |
| An app that only runs MCP servers on your computer | Add a server with the command `npx -y mcp-remote https://<your-domain>/api/mcp`. [mcp-remote](https://www.npmjs.com/package/mcp-remote) passes each call on to the deployment, and needs Node.js. |
| A local dev server | `http://localhost:3000/api/mcp`, from an app that connects from the same machine rather than from its maker's servers. |

| Tools | What they do |
| --- | --- |
| `find_cities`, `open_trip` | Find a city and open a trip in it, as the front page does, named if you like |
| `find_places`, `get_place`, `add_place` | Look for places on a day, read about one, and put it on the day |
| `get_trip`, `get_pdf` | Read the trip with every time, conflict and Google Maps link, or get a PDF with the export's choices |
| `move_stop`, `move_stop_to_day`, `remove_stop`, `set_time_at_place`, `set_note` | Change the stops on a day |
| `set_travel_mode`, `set_day_endpoint`, `set_leaving_time`, `set_day_city`, `suggest_cities`, `swap_days`, `clear_day` | Change a day: how each leg is travelled, where it starts and ends, when it leaves, its city, its place in the trip, swapped with another day, or start it over |
| `rename_trip`, `set_trip_dates`, `add_day`, `delete_day`, `delete_trip` | Change the trip as a whole, a day taken out included |

> [!CAUTION]
> The tools that change a trip take its editing link, so anyone who can read the conversation can change or delete that trip. Give an assistant the editing link only in a conversation you keep to yourself.

> [!NOTE]
> Every call is counted by IP address, or for IPv6 by the /64 network the address is on: 60 requests a minute on the MCP route itself, and the pages' own budgets for searches, place lookups, new trips and changes to a trip, 60 changes a minute shared with the planner. Some apps, claude.ai and ChatGPT among them, call from their maker's servers rather than from your computer, so everyone using one deployment from the same app shares those budgets.

## Project layout

```
src/
  app/        routes: the front page, the trip pages, API route handlers, the MCP server, server actions
  features/   the planner: day planner, place search, place details, map, trip settings
  core/       the domain model and the time engine, in plain TypeScript
  server/     storage, Google calls with their caches and rate limits, PDF printing, and
              the Prisma client, generated into server/generated and never committed
  adapters/   Google Places, Routes, Time Zone and Static Maps, and the straight line fallback
  ui/         generic primitives
prisma/       schema.prisma, the migrations made from it, migrate.sh, which makes them, and
              deploy.sh, which applies them; prisma.config.ts beside it tells the CLI where all is
docs/         design/, the parts of DESIGN.md it links to
logo/         the logo and the lockup
```

The rules the code keeps, from which way dependencies point to what counts as done, are in [CLAUDE.md](CLAUDE.md). The planner's design system is [DESIGN.md](DESIGN.md). Each Markdown file has a line limit, in [.claude/doc-limits.json](.claude/doc-limits.json), and once the setup above has turned it on, `.claude/git-hooks/pre-commit` refuses a commit that would put a file over its limit.

## Troubleshooting

- **"The map is not switched on for this address."** The browser key does not allow the address you are on, such as a dev server on another port. Add the address to the key's websites, or use port 3000.
- **"The map is not switched on for this server."** `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` was not set when the app was built or started. Set it, then restart `pnpm dev` or redeploy.
- **"Place search is not switched on for this server."** `GOOGLE_MAPS_API_KEY` is missing.
- **"DATABASE_URL is not set."** Put the pooled Neon connection string in `.env`.
- **502 from anything using a new table after `pnpm db:migrate`.** A dev server started before the migration still holds the old Prisma client. Restart it.
- **A production deployment fails with "The database does not match prisma/schema.prisma".** The schema changed without a migration, or the live database was changed by hand, and the build log lists what differs. For a schema change, run `pnpm db:migrate --name what-changed`, commit what it writes, and deploy again.
- **A production deployment fails with "This database was set up without migrations and differs".** The live database was set up with `pnpm db:push` and is not what the schema says, as the build log lists. Bring it in line once with `DIRECT_URL='<its direct connection string>' pnpm exec prisma db push`, then deploy again. A variable given on the command line is used before the one in `.env`.
- **"Connection url is empty", from a `pnpm db:` command or a production deployment.** `DIRECT_URL` is not set: in `.env` on your machine, or for Production in Vercel. Add Neon's direct connection string there, then run the command again or redeploy.
- **A production deployment fails on a migration (P3018).** The deployment before keeps running. Take out anything the failed migration left behind, fix it, record it as rolled back with `DIRECT_URL='<the live direct connection string>' pnpm exec prisma migrate resolve --rolled-back <its folder name>`, then deploy again.
- **"No browser to print with."** The PDF export found no Chrome. Set `PDF_CHROME_PATH`.
- **"Ignored build scripts" after adding a package.** pnpm runs a package's own install script only when the package is listed under `pnpm.onlyBuiltDependencies` in `package.json`. Add it there if you trust it and it does not work without.
- **An app cannot connect to `http://localhost:3000/api/mcp`.** Apps that call from their maker's servers, such as claude.ai and ChatGPT, cannot reach your machine. Connect them to a deployment, or point an app that connects from your own computer at the local server.
