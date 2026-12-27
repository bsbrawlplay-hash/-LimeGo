# FreeWhen project status

The original React and Vite project now includes the landing experience and the connected planning app. Start with [README.md](README.md). The approved design is preserved in Git at `approved-phase-1` (05e959c). The first integrated planning checkpoint is `9de936d`. Local visual references from before the changes are in `.qa/baseline/` on the development machine. Current examples are in [docs](docs/).

## Implemented locally

| Milestone | Current result |
| --- | --- |
| A | Original summer hero, articulated Limy reactions, live date, accessible prop interactions, intro, shoreline and scroll-linked invitation plane |
| B | 120 activity ideas, recommendations, landing demos, app discovery, pass-and-play Vibe Match and custom Adventure Roulette |
| C | App routes, onboarding, profiles, optional sound and motion, friends, private Circles, calendar, weekly hours, exceptions and time-zone-aware overlap |
| D | Free Now, Drop-In, fictional mutual interest demo, token-based Quick Rooms, invitations, host controls, RSVP and event management |
| E | Event chat, stickers, report export, polls, tasks, expense allocations, settlement suggestions, directions, calendar export and local daylight estimates |
| F | Shared and personal bucket lists, memory stamps, private notes, organizer captions, summary cards, seven earned cosmetics and event-driven companion poses |
| G | Supabase adapter, account screens, two PostgreSQL migrations, restricted access operations and multi-account voting code. Local SQL and mocked account checks passed. |
| H | Type checks, 45 logic tests, optimized build, landing and workspace journeys, desktop and small-screen checks, database permissions and sign-in fixture passed. See [TESTING.md](TESTING.md). |

## Boundaries

- No public deployment or external account was created. Hosted Auth and cross-device updates have not been verified. Default persistence is this browser. Guest snapshots are editable copies. Local profiles share device access. The separate sample crew is fictional.
- Local Quick Rooms allow guests without email. Cloud rooms require sign-in. Anonymous cross-device guest authorization remains future work. Real Secret Plans require the server functions. In-app reminders do not send push messages.
- The landing character is procedural 3D. In-app poses use illustrated stickers, pre-rendered WebP art and SVG cosmetics. Profile avatars are eight preset illustrations. The broader wardrobe and additional character scenes remain open.
- Weather lookup is off by default. Message reports are downloaded locally and require manual delivery. There is no hosted moderation service. Money tools record costs and reimbursements only.
- The SQL design uses membership tables, validated JSONB records and relational projections. A production authorization review, retention strategy, scalability checks, external provider verification and additional device testing remain open.

## Resume here

For local work, start Vite and visit `/app?demo=1`. For the next integration milestone, use an authorized isolated Supabase project. Apply both migrations in order, set the callback URLs and environment variables in [BACKEND.md](BACKEND.md), then test invitations, chat, mutual interest, uptime after reconnect and group voting across separate signed-in browsers. Verify denial from an unrelated account before any release. Keep [future work](ROADMAP.md) separate from the current app.
