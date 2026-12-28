# LimeGo architecture

## Navigation and rendering

[src/main.tsx](src/main.tsx) loads the original landing page for `/` and the [workspace](src/app/Platform.tsx) for app, room and event routes. A React error boundary and Suspense cover loading failures. In-app links use the History API with popstate notifications. Browser reloads on any of these paths need an index.html fallback. Vite provides that in development and preview.

| Area | Responsibility |
| --- | --- |
| [App](src/App.tsx), [sections](src/sections), [planning](src/planning) | Original landing story, Free Now sample, guest flow, wall-clock grid and snapshot codec |
| [Components](src/components), [scene](src/scene), [journey](src/journey), [motion](src/motion.ts) | Shared identity, SVG portraits, procedural 3D, accessible interactions, intro and scroll-linked plane |
| [Discovery](src/discovery) | Activity definitions, filtering and ranking, Vibe Match, Roulette and shared clay artwork |
| [App](src/app) | Workspace shell, navigation, context, onboarding, dashboard, social features, plan creation, feedback and settings |
| [Data](src/data) | Workspace model, local persistence, authentication, server patches and shared voting |
| [Time](src/time), [rooms](src/rooms) | Recurrence, time conversion, group overlap, private room links, voting and event handoff |
| [Events](src/events) | Event roles, RSVP, chat and stickers, polls, tasks, budget, calendar export and optional forecast |
| [Memories](src/memories) | Personal and group lists, journal, illustrated stamps, summary images and companion cosmetics |
| [SQL migrations](supabase/migrations) | Private workspace storage, member access, validation, revision signals and round operations |

## Workspace lifecycle

The app context holds a current profile, visible workspace, friends, route and actions. Screens mutate a structured clone with `update`. The adapter commits the draft, the workspace receives the accepted state and optional success callbacks run. A failure triggers an error message and reread. The app guards concurrent writes and checks stale state. There is no offline cloud queue or automatic merge.

The legacy landing planner stores a single demo draft and exports a URL fragment. The full app uses version 2 records. The following keys are independent of Supabase Auth storage.

| Key | Scope |
| --- | --- |
| `freewhen.v2.local`, `freewhen.v2.demo` | Origin-local, separate workspaces |
| `fw.mode`, `fw.viewer.<mode>` | Tab mode and local identity with a device fallback for the last local profile |
| `fw.intent`, `fw.window` | Tab handoff for a selected idea or proposed time |
| `fw.vibes.v2.*` | Tab-only pass-and-play round, including cumulative totals and the current unfinished ballot |

Local writes compare the previous serialized value and listen for storage events. This is a convenience for a shared device. It provides no security boundary between profiles. The sample adapter seeds fictional people in its own namespace. Local workspace reset is confirmed and scoped to the chosen workspace. The original guest draft has a separate lifecycle.

Account mode is selected by an authenticated flow or `?cloud=1`. The app never silently falls back to fictional records. Supabase setup, row policies, validated RPCs, revision refresh, provider callbacks and limits are in [BACKEND.md](BACKEND.md). Group voting uses dedicated read, open, cast and close operations. The app polls while visible and supports manual refresh. If a new catalog edition changes IDs, update the server allowlist in a migration as well.

## Scheduling and activity choice

The full calendar represents a week as 672 wall-clock quarter-hours in an IANA time zone. Each date exception replaces its whole local day, including the empty set. The overlap engine walks absolute instants, converts to the participant’s wall time, tracks continuously available attendees and ranks valid windows by attendance, duration and start time. Local clocks can skip or repeat hours during daylight saving changes. Manual time inputs reject skipped times and select the earlier repeated time. Quick Rooms use one-hour selections anchored in the host zone, store instants and display best times in each viewer’s zone. Their availability is independent of the recurring calendar.

Discovery filters incompatible ideas before ranking preferences, novelty and available time. A roulette spin chooses an eligible index and computes a target angle for that slice. Vibe Match weights every voter equally and ranks support before enthusiasm. The local game folds each completed ballot into totals before the next turn. Shared account rounds withhold aggregate results until all participants finish. In small groups, totals can still allow inferences.

## Events and memories

Plan creation can link an event to a room, Drop-In or bucket item. Event attendance, posts, tasks, polls and expense allocations share an event identity. Chat renders message text through React. Reports download on request. There is no remote moderation inbox. Optional weather and mapping interactions are described in [WEATHER.md](WEATHER.md).

Money is stored in integer minor units based on the event currency. Allocation remainders are distributed deterministically. Estimates stay separate from paid costs. Suggested transfers reconcile balances without claiming the minimum possible transfer count. No exchange-rate or payment service is involved.

The passport derives stamps from completed events where the viewer was marked Going. Duration summaries use scheduled minutes. Completing a linked adventure also marks the corresponding wish done. Private notes stay with the profile. Shared captions require organizer opt-in. Dashboard and passport Limy use pre-rendered character artwork with aligned vector accessories. Small reactions use separate illustrated poses. The interactive landing hero uses the articulated WebGL model.

## Runtime costs

Landing and workspace bundles load independently. The event page, passport, account client, QR generator and 3D studio are split out. The hero adapts pixel density, suspends continuous rendering when hidden and offers a still fallback. The invitation plane draws on its own small surface during visible stages. Reduced motion suppresses the landing choreography. The optional sound preference enables a short synthesized effect on trusted button clicks.
