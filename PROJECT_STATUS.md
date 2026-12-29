# LimeGo cloud preview

## Hosted checks

The Supabase project **bsbrawlplay-hash's Project** belongs to the **LimeGo** organization. The initial database had no application tables or migrations. The seven [migration files](supabase/migrations) match the hosted migration history. The original four were renumbered to the versions assigned when hosted. Do not replay them on an existing installation.

- `20261229173851` workspace
- `20261229173853` vibe_rounds
- `20261229173854` catalog
- `20261229173855` savings
- `20261229174332` room_guests
- `20261229174947` conversations
- `20261229175622` sharing_controls

Three temporary identities exercised password sign-in, new-session profile persistence, friend consent, Realtime availability, selected sharing, Circle role checks, chat, unread state, guest ballots, link replacement, event conversion, Vibe results, shared roulette, private interests, Drop-In, expenses, settlement and savings. The unrelated identity failed authorization checks. The anonymous room guest could access only one room and lost access after removal. The hosted runs used independent SDK sessions. See [account setup](BACKEND.md) and [tests](TESTING.md).

## Scope and remaining work

- Sign-in requires a confirmed account. Public registration and recovery email, production redirects and OAuth still need owner setup and end-to-end testing. No paid services were enabled.
- Local profiles, sample friends, landing examples and pass-the-device games stay separate. Account setup can import selected personal preferences and saved ideas by explicit choice.
- An account hosts Quick rooms. Guest links support availability and voting. Guests see confirmation while the invitation is valid. Event conversations, finances and invitations require accounts.
- Direct and Circle chats store text, edits and deletes with 40-message pages. Rich reactions, replies, pins and stickers are event features. The Inbox groups recent changes and supports read actions. No background push.
- Roles allow owners to assign admins for Circle name, color and preferences. Owners manage members. Achievements derive from workspace data. Persistent one-time reward delivery, full notification coverage, media uploads and a complete financial audit log remain open. No payments.
- The current workspace projection, event JSON documents, directory size and serialized writes limit scale. Test concurrent load, retries, retention, account erasure in shared records and public abuse controls before broad rollout.
