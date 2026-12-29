# LimeGo accounts

Cloud builds use Supabase Auth and PKCE. A fresh browser defaults to accounts. **Try Demo** and **Use a local profile** select separate browser workspaces. Anyone using this browser can access local profiles. Only personal saved ideas, dismissed ideas, preferences and budget can be imported during setup, with explicit consent.

## Owner setup

1. Keep the private `fw` schema outside the Data API. Use the [versioned migrations](supabase/migrations) in order for a new project only. The hosted LimeGo project has these already. Check the [deployment status](PROJECT_STATUS.md) before making changes.
2. The hosted Auth Site URL is set to `https://bsbrawlplay-hash.github.io/-LimeGo/`. The hosted allowlist includes these [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) for PKCE sign-in, verification and recovery. Complete links in the requesting browser.

   - `https://bsbrawlplay-hash.github.io/-LimeGo/?p=app&cloud=1`
   - `https://bsbrawlplay-hash.github.io/-LimeGo/?p=app&cloud=1&reset=1`
   - `http://127.0.0.1:5173/app?cloud=1`
   - `http://127.0.0.1:5173/app?cloud=1&reset=1`
   - `http://localhost:5173/app?cloud=1`
   - `http://localhost:5173/app?cloud=1&reset=1`

3. Keep confirmation enabled. In [Auth → SMTP Settings](https://supabase.com/dashboard/project/polmycjqrqcthbowxiky/auth/smtp), configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) with a verified sender, SMTP host, port, username and password in Supabase Auth. The built-in mailer is restricted to project team addresses and two messages per hour. Use standard confirmation URLs that honor the requested redirect. Test signup, login and recovery with an external inbox. Check rate limits and enable appropriate bot protection before promoting signup.
4. Optional Google and GitHub login require separate provider applications. Register `https://polmycjqrqcthbowxiky.supabase.co/auth/v1/callback` with each provider. Enter each client ID and secret only in the corresponding Supabase Auth provider settings. The browser checks enabled providers before showing buttons.
5. Local builds read only the project URL and publishable key from ignored `.env.local` using [.env.example](.env.example). Run `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Empty values keep the project local. GitHub Pages builds use the corresponding repository variables. Never put server credentials in frontend configuration.
6. Pages uses query paths under the repository directory to keep links reloadable. Keep this GitHub Pages origin limited to trusted projects because browser storage is shared across paths. A dedicated origin is preferable before handling sensitive records.

## Data and permissions

The SQL migrations enable row-level security on all application tables. Anonymous callers have no workspace access. Authenticated clients can read their own `public.fw_sync` counter. Raw tables and views in `fw` have no client table grants. Authenticated clients have execute grants for the small set of workspace and round operations. The public RPCs are invokers that call scoped definer functions with an empty search path. Authenticated functions derive the actor from `auth.uid()`, check relationships and return filtered records. Review [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [function privileges](https://supabase.com/docs/guides/database/functions) before changing these grants.

| Area | Server behavior |
| --- | --- |
| Directory and time | Signed-in users can discover basic profile details including display name, username, avatar and accessory. Friends see preferences. Calendar slots, exceptions and live statuses follow individual sharing settings. Private notes, budget, saved ideas and block lists stay with their owner. |
| Friends and Circles | The recipient accepts a request. Invitees join a Circle themselves. The owner manages membership and delegates appearance and preferences to admins. Shared list access follows direct friendship or Circle membership. |
| Secret Plans | Only the sender sees an unmatched request. The database checks friendship, both opt-ins, blocks, expiration and compatible activities before exposing a reciprocal request. A one-sided request generates no peer notification. |
| Quick Rooms | The room ID alone gives no membership. A valid token previews room information with the participant list hidden. Joining adds the caller only. Each participant edits their own hours and ballot. The host manages access, can rotate the token and can close voting. Expiration removes guest access. The only anonymous operation is fw_guest. It issues a scoped, random credential on entry, stores its digest and accepts only that guest’s ballot. The UI checks for updates every ten seconds while visible. |
| Events | The organizer manages participants and event details. Participants can update their own RSVP, chat, react, vote and collaborate on tasks and expenses. The server checks allocations, author permissions and settlement parties. Shared captions require organizer opt-in. Anonymous polls mask other voters' identifiers. Small groups may still infer choices. |
| Group Vibe Match | An owner includes 2–12 players with accepted host friendships and no blocked pairs. Each submits one immutable ballot for 1–5 catalog cards. The RPC returns who submitted and releases aggregate scores only after everyone votes. Small groups can sometimes infer choices. A participant can cancel an unfinished round for everyone. A block, loss of a host friendship or member deletion retires affected rounds. |

`fw_read` projects the current workspace. `fw_apply` checks each change against the caller's previous visible record and applies the batch atomically. Stale edits fail with SQLSTATE `40001`. Refresh and reapply the intended change. Profile and plan children use JSONB and relational views alongside membership and relationship tables. Database triggers award unique achievements, unlock matching accessories and record changes to event finances. Cloud rewards persist after a source item changes. Local rewards still derive from the local workspace. Inbox records, message read positions, roulette results and conversation history persist separately.

Direct and Circle conversations use an authorized 40-message page with a timestamp and ID cursor. Replies must point to a visible message in the same conversation. Each user can leave one reaction per message. Authors can pin their own messages and Circle managers can pin members’ messages. Invalidated friendships, revoked memberships and blocks are checked on each call. Financial history loads on demand in 25-entry pages. It records actors and changes in integer minor units for as long as the underlying event exists.

The cloud adapter listens for its per-account revision counter, then reads a fresh filtered workspace. It also refreshes when the tab becomes visible, on reconnect and once a minute while visible. Shared voting rounds use separate `fw_vibe_list`, `fw_vibe_open`, `fw_vibe_cast` and `fw_vibe_close` RPCs with manual refresh and a 15-second visible-tab poll. Pass-and-play voting stays in the current browser tab.

## Verification and limits

Run these from the project root after `npm ci`. Neither test requires a Supabase account.

```sh
npm run test:backend
node tests/auth.mjs
```

The first creates an in-memory PGlite database, applies all migrations and exercises restricted roles with three synthetic users. It checks the catalog IDs, permissions, stale writes, matching, collaborative actions, revocation and aggregate voting. The fixture disappears when the process ends. The second runs a temporary Vite instance and a headless browser, intercepts Auth requests and checks the email form, room destination, restored voting link and local navigation. Set `BROWSER_CHANNEL` if the installed browser differs from the default Edge on Windows or Chrome elsewhere.

See [project status](PROJECT_STATUS.md) for the hosted verification record and remaining configuration.

Current limits include a whole-workspace read, a serialized write transaction, 128 changes per batch, a 128 KiB profile cap and a 1 MiB cap per plan including its chat. Plan for pagination, retention and deletion workflows, abuse limits, provider monitoring and an independent policy review before production use.

[Supabase Free allowances](https://supabase.com/docs/guides/platform/billing-on-supabase) include 500 MB database size per project, 5 GB egress, 2 million Realtime messages and 200 peak Realtime connections. Check live usage and limits before inviting a larger group. Free hosting has no capacity guarantee.
