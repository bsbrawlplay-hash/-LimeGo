# LimeGo public preview · 0.1.0

[Getting started](README.md#getting-started) · [Testing](TESTING.md) · [Roadmap](ROADMAP.md)

## Ready to try locally

The application runs without an account. Use the fictional sample crew to explore overlapping schedules, friend groups, Drop-In invitations, private rooms, shared activity choices and event planning. Local and sample workspaces are separate and stay in this browser. Profile switching is a demo convenience and does not authenticate users.

The activity catalog has 522 entries and 73 shared WebP illustrations, including the savings pig. The [miniature studio](scripts/miniatures) contains the source models. The [mascot detail sheet](docs/limy-details.png) shows the character and prop work.

The original FreeWhen package name, storage prefixes and existing activity identifiers are retained for compatibility. The public product name is LimeGo.

## Verification

The preview passed the Node 24 production build, 51 logic tests and 13 in-memory database checks. Portfolio screens were captured in a clean browser context against the production build. [Testing](TESTING.md) distinguishes the broader browser journeys from these checks.

## Boundaries

- Account mode is optional. Hosted authentication, email delivery, provider redirects, access revocation and cross-device changes require verification on a configured project. See [Backend](BACKEND.md).
- Local Secret Plans should use fictional profiles. Guest snapshot links contain the sample names and hours in the fragment.
- Savings, reimbursements and expenses are ledger entries. No payment service is connected.
- Ask Limy runs local rules. Optional browser inference requires consent and an installed model. The model interface has been exercised with simulated APIs.
- Forecast requests are opt-in. See [Weather](WEATHER.md).
- No public app deployment has been verified. The GitHub release is a source preview.
