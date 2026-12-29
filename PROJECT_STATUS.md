# LimeGo cloud preview

[Live Demo](https://bsbrawlplay-hash.github.io/-LimeGo/) · [Pages deployment](https://github.com/bsbrawlplay-hash/-LimeGo/actions/runs/52580575926) · [Owner setup](BACKEND.md)

## Hosted checks

The Supabase project **bsbrawlplay-hash's Project** belongs to the **LimeGo** organization. The initial database had no application tables or migrations. The nine [migration files](supabase/migrations) match the hosted migration history. The original four were renumbered to the versions assigned when hosted. Do not replay them on an existing installation.

- `20261229173851` workspace
- `20261229173853` vibe_rounds
- `20261229173854` catalog
- `20261229173855` savings
- `20261229174332` room_guests
- `20261229174947` conversations
- `20261229175622` sharing_controls
- `20261229181652` conversation_tools
- `20261229182047` milestones_and_ledger

Three temporary identities exercised password sign-in, new-session profile persistence, friend consent, Realtime availability, selected sharing, Circle role checks, chat, unread state, guest ballots, link replacement, event conversion, Vibe results, shared roulette, private interests, Drop-In, expenses, settlement and savings. The unrelated identity failed authorization checks. The anonymous room guest could access only one room and lost access after removal. The hosted runs used independent SDK sessions. See [account setup](BACKEND.md) and [tests](TESTING.md).

GitHub Actions built and deployed the production bundle under `/-LimeGo/`. The HTTPS site passed a browser check for signup navigation, confirmed-account login, reload, profile navigation, demo isolation and a private event deep link. A separate mobile-sized guest session joined a room on the public site, submitted an hour, and reloaded with the selection intact. The host saw the guest and overlap through Realtime. The site URL and six callback URLs were saved in Supabase Auth.

All 51 unit tests, the embedded PostgreSQL suite, and mocked PKCE browser flow passed. The hosted SDK also verified password change, sign-out, fresh password login and deletion checks. The database denied a wrong target and missing confirmation. All three controlled accounts were removed. Follow-up queries found zero matching accounts, profiles, hosted plans, revision counters, wheels or notifications.

Additional hosted checks verified scoped replies, reaction privacy, sticker validation, author and moderator controls, retry deduplication, unread markers and cursor pagination. A separate two-browser test checked live delivery, replies with Limy, reactions, pins and mobile reload. The finance log returned the expected cost, transfer and contribution records. An unrelated user was denied. A completed plan earned one reward and the database rejected an unearned accessory.

The Supabase security advisor reported private tables with RLS and no policies, which intentionally deny direct client access. Leaked-password protection remains disabled. No privileged keys are part of the frontend.

## Scope and remaining work

- Sign-in requires a confirmed account. Public registration and password recovery emails require a custom sender. The hosted email links and OAuth flows remain unverified. Google and GitHub login stay hidden until configured. No paid services were enabled.
- Local profiles, sample friends, landing examples and pass-the-device games stay separate. Account setup can import selected personal preferences and saved ideas by explicit choice.
- An account hosts Quick rooms. Guest links support availability and voting. Guests see confirmation while the invitation is valid. Event conversations, finances and invitations require accounts.
- Direct and Circle chats include replies, Limy stickers, quick messages, reactions, pins, edit and delete controls, 40-message pages and per-user unread counts. The Inbox groups recent changes and supports read actions. No background push.
- Roles allow owners to assign admins for Circle name, color and preferences. Owners manage members. The server awards unique collectibles from completed plans, list items and compatible online votes. Financial history is scoped to an event and covers changes made after the ninth migration. Deleting an event removes that history. No banking services or media uploads are enabled.
- The current workspace projection, event JSON documents, directory size and serialized writes limit scale. Test concurrent load, retries, retention, account erasure in shared records and public abuse controls before broad rollout.
