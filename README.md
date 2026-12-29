![LimeGo — Less planning. More living. Limy floats in a swim ring beside a summer calendar.](docs/assets/branding/hero.png)

<p align="center">
  <strong>A social planner for the friends who keep saying “we should do something.”</strong><br>
  Find a time, pick an activity and make plans everyone can follow.
</p>

<p align="center">
  <a href="https://bsbrawlplay-hash.github.io/-LimeGo/"><strong>Live Demo</strong></a> &nbsp; · &nbsp;
  <a href="https://bsbrawlplay-hash.github.io/-LimeGo/?p=app&demo=1">Try the sample crew</a><br><br>
  <a href="https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Trailer-1080p.mp4"><img src="docs/assets/branding/watch-btn.png" width="158" alt="Watch trailer"></a>
  <a href="#features"><img src="docs/assets/branding/explore-btn.png" width="169" alt="Explore features"></a>
  <a href="#getting-started"><img src="docs/assets/branding/start-btn.png" width="162" alt="Getting started"></a>
</p>

<p align="center">
  <img src="docs/assets/branding/react.svg" alt="React 19">
  <img src="docs/assets/branding/typescript.svg" alt="TypeScript">
  <img src="docs/assets/branding/vite.svg" alt="Vite">
  <img src="docs/assets/branding/three.svg" alt="Three.js">
</p>

[![Watch the 35-second LimeGo trailer. Opens the full HD MP4 from GitHub Releases.](docs/assets/trailer/watch.png)](https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Trailer-1080p.mp4)

<p align="center"><a href="https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Trailer-1080p.mp4">Full HD trailer · 35 seconds</a> &nbsp; · &nbsp; <a href="https://github.com/bsbrawlplay-hash/-LimeGo/releases/tag/v0.1.0">Public preview, vertical film and editable source</a></p>

## From group chat to sunset picnic

Friday works for two people. Saturday works for everyone, but the picnic idea is now forty messages up the chat. LimeGo keeps the four decisions that matter together.

| Question | Try it with the sample crew |
| --- | --- |
| **Who's free?** | Pick the Weekend Crew in Availability and look for a stretch of time the same people can make. |
| **What should we do?** | Ask Limy for an outdoor idea under $15 each, then pass the phone around for a vote. |
| **Where should we go?** | Choose an idea and add a meeting place to the invitation. Everyone can find it again in the event. |
| **How do we make it happen?** | Assign the blanket, collect RSVPs and divide the grocery bill. After the outing, collect a passport stamp. |

**[Live Demo](https://bsbrawlplay-hash.github.io/-LimeGo/)** runs on GitHub Pages with Supabase. Select **Try Demo** for fictional friends. Confirmed accounts can plan across devices. Public registration and recovery emails still require [sender setup](BACKEND.md).

**Invite friends** from Friends by sharing your profile or searching for a username. To include someone without an account, open **Plans → Quick rooms → New room**, then share the invitation link or QR code privately. Guests choose **Join room as guest**, add a name and mark their hours. The host can create an event from Best times. Only invited accounts can enter the private event.

![Decorative summer wave](docs/assets/dividers/swell.svg)

## Features

| Home | Shared availability |
| :---: | :---: |
| [![Jamie’s sample dashboard with an upcoming picnic and two free friends](docs/assets/screenshots/dashboard.webp)](docs/assets/screenshots/dashboard.webp) | [![Weekly availability with three friends selected and a suggested evening window](docs/assets/screenshots/calendar.webp)](docs/assets/screenshots/calendar.webp) |

**Inbox.** Open a friend or Circle to send messages, reply with a Limy sticker, react, or find a pinned update. Unread counts follow your account across devices.

**Availability, Friends & Circles.** Mark a weekly routine, override a specific date and compare schedules across time zones. Save a regular group as a Circle. For an impromptu meetup, set a temporary **Free Now** status or send a **Drop-In** invitation.

**Discover & Ask Limy.** Browse 522 ideas across 20 categories. Filter by group size, budget, mood and time. Ask Limy turns a phrase into editable filters using local rules. An experimental browser model can help interpret requests on supported devices with an existing model and your consent.

| Vibe Match | Adventure Roulette |
| :---: | :---: |
| [![A Coffee Shop Adventure card with Skip, Like and Love controls](docs/assets/screenshots/vibe-match.webp)](docs/assets/screenshots/vibe-match.webp) | [![An illustrated activity wheel beside per-person spending and group size controls](docs/assets/screenshots/roulette.webp)](docs/assets/screenshots/roulette.webp) |

**Two ways to decide.** Take turns choosing Skip, Like or Love. Vibe Match ranks ideas by the number of people interested, then by enthusiasm. Prefer a surprise? Roulette builds the wheel from eligible activities and lands on the selected slice.

**Quick Plan & events.** Pick an idea, choose a date and invite people. Follow up in the event with RSVPs, conversation, polls and a checklist. Quick Rooms give a group a separate set of hours to vote on.

| Expenses & savings | Memory Passport |
| :---: | :---: |
| [![Picnic expenses and a savings goal with three fictional contributors](docs/assets/screenshots/expenses.webp)](docs/assets/screenshots/expenses.webp) | [![Four stamps for the sample crew’s completed outings](docs/assets/screenshots/passport.webp)](docs/assets/screenshots/passport.webp) |

**Money and memories.** Compare costs with the budget, record contributions and review suggested reimbursements. LimeGo tracks amounts without moving money. When the organizer completes an event, attendees marked Going get a passport stamp. Add a note or download a summary.

<details>
<summary><strong>See the landing page, activity library, plan creator and event overview</strong></summary>

| Landing page | Discover |
| :---: | :---: |
| [![Limy in orange sunglasses alongside the Find a time button](docs/assets/screenshots/landing.webp)](docs/assets/screenshots/landing.webp) | [![Illustrated activity cards filtered by budget](docs/assets/screenshots/discover.webp)](docs/assets/screenshots/discover.webp) |

| Quick Plan | Event overview |
| :---: | :---: |
| [![Choosing the date, duration and guests for Sunset Picnic](docs/assets/screenshots/quick-plan.webp)](docs/assets/screenshots/quick-plan.webp) | [![A picnic meeting point, schedule, attendance and checklist](docs/assets/screenshots/event.webp)](docs/assets/screenshots/event.webp) |

</details>

*Captured from a local production build with fictional profiles and example events. Select any screenshot to open it at full size.*

## Getting started

Use **Node.js 24** and **npm**. No environment file is required for local planning.

```sh
git clone https://github.com/bsbrawlplay-hash/-LimeGo.git LimeGo
cd LimeGo
npm ci
npm run dev
```

Open the address printed by Vite. Append `/app?demo=1` for Jamie and the sample crew, or `/app?local=1` for an empty workspace. Switch profiles from the avatar menu. On Windows, you can also run [Start LimeGo.cmd](Start%20LimeGo.cmd) after installation.

| Mode | Where the data goes |
| --- | --- |
| Guest “Find a time” | The link fragment contains a snapshot of names and hours. Anyone who gets the link can read it. Subsequent edits stay with each copy. |
| Sample crew and local profiles | Separate localStorage records. Tabs on the same origin can see changes. Anyone using that browser can switch profiles. Local room links and QR codes do not sync devices. |
| Cloud accounts | Supabase Auth, private PostgreSQL records and account-scoped Realtime updates. See [verified features and limits](PROJECT_STATUS.md). |
| Cloud Quick rooms | Account hosts share an expiring invitation. Guests can use a scoped room session without registering. Host updates use Realtime and guest pages check every ten seconds while visible. |

For optional services, copy [.env.example](.env.example) to `.env.local` and follow [account setup](BACKEND.md) or [forecast setup](WEATHER.md). Offline daylight estimates work without a weather service.

<details>
<summary><strong>Build, test and work with the trailer</strong></summary>

```sh
npm test
npm run test:backend
npm run build
npm run preview
```

The build runs strict TypeScript checks before Vite writes `dist/`. The database suite uses in-memory PGlite. See [Testing](TESTING.md) for browser journeys and authentication fixtures.

For the film, extract the [Remotion source archive](https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Remotion-Source.zip) into a separate folder. Run `npm ci` there, then `npm run dev` to edit or `npm run export` to rebuild the films, poster and GIF. Run `npm run verify` to check the outputs.

</details>

## Under the Hood

- **A group has to stay free together.** A headcount can hide a change of people halfway through a meeting. The [overlap engine](src/time/overlap.ts) tracks who remains available across consecutive quarter-hours. It checks each instant against that person's local clock, including daylight saving changes.
- **Constraints come first.** The [discovery engine](src/discovery/engine.ts) rules out ideas that exceed the budget or cannot accommodate the group before scoring preferences. The wheel samples without replacement and favors distinct illustrations.
- **Every cent has a destination.** [Split calculations](src/events/money.ts) use integer minor units and assign rounding remainders deterministically. Estimates stay separate from paid costs and recorded reimbursements.
- **Local saves can conflict too.** The [browser adapter](src/data/local.ts) compares the last read value with current storage before writing. The [cloud adapter](src/data/cloud.ts) refreshes the visible workspace when the account revision changes.

<details>
<summary><strong>Architecture and technology stack</strong></summary>

```text
src/
  app/  components/            Workspace, onboarding, profiles and shared UI
  time/  planning/  rooms/      Recurring schedules, guest snapshots and room voting
  discovery/                   Catalog, recommendations, card deck and roulette
  events/  memories/           Plans, budgets, journals and passport
  data/                        Local and optional cloud adapters
  scene/  journey/  sections/  Limy, the flight path and landing page
public/                        Brand assets, miniatures and attribution
scripts/                       3D asset production
supabase/migrations/           Database changes and access rules
tests/                         Browser and database integration tests
docs/assets/                   Portfolio graphics and screenshots
```

| Area | Tools |
| --- | --- |
| Interface | React 19, TypeScript, Vite, custom CSS, Phosphor Icons |
| Animation and graphics | GSAP, Three.js, React Three Fiber, Blender, SVG and WebP |
| Persistence | Browser storage, optional Supabase Auth, PostgreSQL and Realtime |
| Verification | Node test runner, Playwright Core and PGlite |
| Trailer | Remotion and FFmpeg, distributed separately through GitHub Releases |

[Architecture and data flow](ARCHITECTURE.md) · [Project status](PROJECT_STATUS.md) · [Roadmap](ROADMAP.md)

</details>

## Design system

![Bricolage Grotesque and Plus Jakarta Sans above the eight LimeGo brand colors](docs/assets/branding/palette.png)

Bricolage Grotesque gives the headlines their round shapes. Plus Jakarta Sans keeps schedules and balances legible. Limy waves, winks and reacts to touch. His landing-page rig pauses offscreen, and the workspace uses lightweight renders. The clay miniatures give activities a recognizable silhouette even on a small voting card.

[Design tokens and motion](DESIGN_SYSTEM.md) · [Artwork, fonts and credits](docs/ASSETS.md)

![Dotted airplane route](docs/assets/dividers/route.svg)

## Author

[Omar Ismayilzada](https://github.com/bsbrawlplay-hash) · [Development milestones](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

No project-wide software license has been selected. See [asset notes](docs/ASSETS.md) for the branding, promotional materials and third-party notices.

<p align="center"><img src="docs/assets/branding/flight.png" width="126" alt="LimeGo’s orange propeller plane"><br><strong>Good times start with a simple plan.</strong><br>LimeGo · Less planning. More living.</p>
