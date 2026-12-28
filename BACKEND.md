# LimeGo account mode

Local planning works with an empty environment. Use **Get started** for a profile saved in this browser or **Explore sample crew** for fictional people. These workspaces have separate storage keys. Anyone with access to that browser can switch local profiles. Use the fictional workspace to try Secret Plans. Cloud mode starts with an authenticated account and its own server data. There is no import of local or sample records.

## Connect an isolated Supabase development project

1. Use an authorized Supabase development project with Auth and PostgreSQL 15 or newer. Choose a fresh database for these initial migrations. They create a new `fw` schema and run once in filename order.
2. Apply each pending migration once in filename order with the project migration role. Start with [workspace](supabase/migrations/202612270001_workspace.sql) and [Vibe Match](supabase/migrations/202612270002_vibe_rounds.sql) on a fresh database. Existing installations with both already applied only need the [expanded activity catalog](supabase/migrations/202612270003_catalog.sql) and [shared savings](supabase/migrations/202612270004_savings.sql).
3. Keep `fw` outside the schemas exposed by the Data API. The browser uses the RPCs in `public`. Check that `public.fw_sync` is in the `supabase_realtime` publication. The first migration adds it if the publication exists. Only this counter needs Postgres Changes. See [Supabase Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).
4. Set the Auth site URL to the exact development origin, for example `http://127.0.0.1:5173`. Allow `http://127.0.0.1:5173/app?cloud=1` as a redirect URL. Use the same host and port in the browser. For a different host or port, change both URLs. See [redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls).
5. Configure the providers below. Copy [.env.example](.env.example) to `.env.local` and fill in the project URL and **publishable** key from the development project. The client expects an `sb_publishable_` key. Vite embeds browser variables in the served code. Keep service-role keys, secret keys, database credentials and provider secrets out of this file and all frontend code.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
```

6. Stop and restart Vite with `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Choose **Sign in** on the landing page or open `/app?cloud=1`. New users complete profile setup. Use the profile menu to sign out. To return to local-only development, remove both values and restart Vite.

## Auth callbacks

**Email** uses a one-time link. Enable email sign-in and configure the Magic Link template to pass the email token hash to the client. Configure the signup confirmation template with the same target if the project sends a separate first-user confirmation. Preserve the fragment marker and the `type=email` parameter.

```html
<a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&amp;type=email">Open LimeGo</a>
```

The client removes the fragment from browser history and calls `verifyOtp`. It checks the returned address against the last request in this browser. The local request record expires after one hour and the provider may expire a token sooner. Use the most recent email and open it in the same browser profile that requested it. See [Supabase passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless) and [email templates](https://supabase.com/docs/guides/auth/auth-email-templates).

**Google** uses PKCE. Enable the Google provider in Supabase and configure the provider's client ID and secret in the Supabase dashboard. Register the Supabase Auth callback shown there as the Google redirect URI. The final application return URL is `/app?cloud=1`. See [Supabase Google login](https://supabase.com/docs/guides/auth/social-login/auth-google).

The app keeps a pending return destination in browser storage for up to an hour. The provider receives the fixed application callback. LimeGo resumes same-origin room invitations, event pages, friend searches or shared voting rounds after sign-in. Treat a room invitation link as private. A holder can join an open cloud room after signing in.

## Data and permissions

The SQL migrations enable row-level security on all application tables. Anonymous callers have no workspace access. Authenticated clients can read their own `public.fw_sync` counter. Raw tables and views in `fw` have no client table grants. Authenticated clients have execute grants for the small set of workspace and round operations. The public RPCs are invokers that call scoped definer functions with an empty search path. These functions derive the actor from `auth.uid()`, check relationships and return filtered records. Review [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [function privileges](https://supabase.com/docs/guides/database/functions) before changing these grants.

| Area | Server behavior |
| --- | --- |
| Directory and time | Signed-in users can discover basic profile details including display name, username, avatar and accessory. Friends see preferences. Calendar slots, exceptions and live statuses follow individual sharing settings. Private notes, budget, saved ideas and block lists stay with their owner. |
| Friends and Circles | The recipient accepts a request. Invitees join a Circle themselves. The owner manages the group and can remove members. Shared list access follows direct friendship or Circle membership. |
| Secret Plans | Only the sender sees an unmatched request. The database checks friendship, both opt-ins, blocks, expiration and compatible activities before exposing a reciprocal request. A one-sided request generates no peer notification. |
| Quick Rooms | The room ID alone gives no membership. A valid token previews room information with the participant list hidden. Joining adds the caller only. Each participant edits their own hours and ballot. The host manages access, can rotate the token and can close voting. Expiration removes guest access. |
| Events | The organizer manages participants and event details. Participants can update their own RSVP, chat, react, vote and collaborate on tasks and expenses. The server checks allocations, author permissions and settlement parties. Shared captions require organizer opt-in. Anonymous polls mask other voters' identifiers. Small groups may still infer choices. |
| Group Vibe Match | An owner includes 2–12 players with accepted host friendships and no blocked pairs. Each submits one immutable ballot for 1–5 catalog cards. The RPC returns who submitted and releases aggregate scores only after everyone votes. Small groups can sometimes infer choices. A participant can cancel an unfinished round for everyone. A block, loss of a host friendship or member deletion retires affected rounds. |

`fw_read` projects the current workspace. `fw_apply` checks each change against the caller's previous visible record and applies the batch atomically. Stale edits fail with SQLSTATE `40001`. Refresh and reapply the intended change. Profile and plan children use JSONB and relational views alongside membership and relationship tables. Achievements, cosmetic inventory and reminder counts currently derive from workspace data in the app. The corresponding database tables reserve future persistence.

The cloud adapter listens for its per-account revision counter, then reads a fresh filtered workspace. It also refreshes when the tab becomes visible, on reconnect and once a minute while visible. Shared voting rounds use separate `fw_vibe_list`, `fw_vibe_open`, `fw_vibe_cast` and `fw_vibe_close` RPCs with manual refresh and a 15-second visible-tab poll. Pass-and-play voting stays in the current browser tab.

## Verification and limits

Run these from the project root after `npm ci`. Neither test requires a Supabase account.

```sh
npm run test:backend
node tests/auth.mjs
```

The first creates an in-memory PGlite database, applies all migrations and exercises restricted roles with three synthetic users. It checks the catalog IDs, permissions, stale writes, matching, collaborative actions, revocation and aggregate voting. The fixture disappears when the process ends. The second runs a temporary Vite instance and a headless browser, intercepts Auth requests and checks the email form, room destination, restored voting link and local navigation. Set `BROWSER_CHANNEL` if the installed browser differs from the default Edge on Windows or Chrome elsewhere.

Hosted Auth, email delivery, Google OAuth, Data API grants and cross-device Realtime delivery still require a configured project. For acceptance testing use two authorized development accounts in separate browser profiles and a third uninvolved account. Verify invitations, status updates, event chat, vote privacy, expiry and revocation across sessions. Confirm the third account cannot read a private event or cast a vote. Test simultaneous writes and reconnect behavior before broader use.

Current limits include a whole-workspace read, a serialized write transaction, 128 changes per batch, a 128 KiB profile cap and a 1 MiB cap per plan including its chat. Plan for pagination, retention and deletion workflows, abuse limits, provider monitoring and an independent policy review before production use.
