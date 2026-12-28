# LimeGo

**Less planning. More living.**

LimeGo is a social planner for finding a shared opening, choosing an activity and getting everyone there. The original summer landing page leads into a working React application. Local planning works without a signup, API key or subscription.

![LimeGo’s cream hero with Limy and the floating calendar](docs/hero.png)

## Start locally

Use Node.js 24 and npm. In the project directory run the following commands.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL Vite prints, normally [127.0.0.1:5173](http://127.0.0.1:5173/). On Windows, [Start LimeGo.cmd](Start%20LimeGo.cmd) also starts Vite and opens the site. It can use the original machine’s local npm fallback. Use Ctrl+C in the server terminal to stop it.

| Entry | What to try |
| --- | --- |
| [Landing page](http://127.0.0.1:5173/) | Tap Limy’s sunglasses or the calendar, draw a free window, swipe the sample deck and spin the wheel. |
| [Local workspace](http://127.0.0.1:5173/app?local=1) | Create a profile, set your time zone, add a guest from the avatar menu and make a plan. |
| [Sample crew](http://127.0.0.1:5173/app?demo=1) | Try a group calendar, a Drop-In or mutual Secret Plans with fictional profiles. Switch players from the avatar menu. |

![The local sample dashboard with Jamie and two fictional friends](docs/workspace.png)

## A first adventure

1. Open **Get started**. Choose a portrait, a unique username, a recurring schedule and sharing preferences.
2. In **Quick rooms**, start a room, mark consecutive hours and choose an activity. Use **Share** to copy the private link. In local mode open the link in this browser and add or switch to another guest through the avatar menu. Join as that guest, mark hours and vote.
3. As host, select **Make event** under a suggested time. Invitees can RSVP from their inbox. Alternatively, choose a group in **Availability** and hand a shared window to **Vibe Match**.
4. Use the event tabs for messages, polls, checklists, costs and optional savings goals. Expense allocations use integer currency units. A recorded settlement tracks a reimbursement and never moves money.
5. Complete the event as organizer. People marked **Going** get a stamp. Open the stamp for notes or download a summary from **Passport**.

![LimeGo guest planning, Adventure Roulette and activity artwork](docs/clay.png)

## Discover and plan

Use **Discover → Ask Limy** to describe an outing and edit the matched filters. The optional on-device interpreter uses an already-installed model with your consent. Open **Make a plan** to choose an activity, time and guests, then confirm. Leave the budget blank to skip it or choose **Free** for a zero budget.

The [clay studio](scripts/miniatures/studio.py) produces transparent WebPs in Blender 5. Run `blender -b --factory-startup --python scripts/miniatures/studio.py -- all` or replace `all` with asset names such as `go-kart pizza`. Artwork assignments are in [toys.ts](src/discovery/toys.ts).

## What is shared

- **Find a time** opens the original guest demo. Its URL fragment carries an editable snapshot. Anyone with the link can read its sample names and hours. Each copy evolves separately.
- Local and sample workspaces persist in separate browser storage. Changes propagate between tabs of the same origin. Anyone using that browser can switch local profiles. Local links and QR codes do not transport a workspace to another device. Use fictional profiles for Secret Plans.
- Account mode uses the optional [Supabase setup](BACKEND.md). It requires a configured project and authentication. A private room link in this mode requires sign-in. Shared voting is available under **Vibe Match → Across devices**. The group sees scores after the last submission.
- Event daylight estimates run locally with manual coordinates. City forecasts require a separate opt-in configuration and an explicit lookup. See [Weather and daylight](WEATHER.md).
- Interaction sounds are off by default. Settings offers controls for motion, Limy, reminders and visibility.

## Engineering

React 19, TypeScript, Vite, Three.js, React Three Fiber, GSAP and Phosphor Icons power the interface. The catalog contains 522 activities in 20 categories with cost estimates, instructions, materials, accessibility notes and checklists. Limy’s original procedural 3D rig, fallback renders, illustrated portraits and activity artwork live in this repository. Local Fontsource fonts and Phosphor license notices are in [public/licenses](public/licenses/).

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Strict TypeScript checks |
| `npm test` | Business logic tests |
| `npm run build` | Type check and produce the optimized build in `dist/` |
| `npm run preview` | Preview the current build |
| `npm run test:browser` | Landing, guest demo and responsive checks |
| `npm run test:scene` | Character controls, airplane, motion and browser timing sample |
| `npm run test:workspace` | Multi-profile planning journey through the passport |
| `npm run test:backend` | Apply migrations and test permissions in PGlite |
| `npm run test:auth` | Intercepted authentication and shared voting journey |
| `npm run art` | Regenerate Limy WebPs and transparent PNG decorations from the original models |

Build before running the production browser tests. Playwright Core uses an installed Edge on Windows or Chrome on other systems. Set `BROWSER_CHANNEL` for a different installed channel.

[Project status](PROJECT_STATUS.md) · [Architecture](ARCHITECTURE.md) · [Design system](DESIGN_SYSTEM.md) · [Testing](TESTING.md) · [Roadmap](ROADMAP.md)
