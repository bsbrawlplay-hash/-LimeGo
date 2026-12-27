# Verification guide

The current local build was checked on Windows with Node 24.24.0, npm 11.6.2 and headless Microsoft Edge through Playwright Core. The browser checks run with isolated test data. Use an installed Chrome outside Windows or override the channel with `BROWSER_CHANNEL`.

## Reproduce

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run test:browser
npm run test:scene
npm run test:workspace
npm run test:backend
npm run test:auth
```

The landing, scene and workspace tests each start their own local Vite preview of `dist/`. Rebuild after source changes. The authentication fixture starts an isolated development server and intercepts account requests. No external account or provider key is necessary. In PowerShell, set `$env:QA_IMAGES='1'` to retain captures in the ignored `.qa/` folder. The scene test and full landing walkthrough need a WebGL 2 capable browser. Fallback behavior has a separate check.

## Recorded results

| Check | Result and coverage |
| --- | --- |
| TypeScript and Vite | Passed strict checks and the optimized build. The Windows launcher passed its command availability check. |
| Node test runner | 45 passed across eight suites. Includes recurrence, exceptions, date boundaries, DST gaps and folds, fractional offsets, stable attendance, budgets, eligibility, voting, roulette alignment, scheduling access, expiry, permissions, chat, polls, currency precision, rounding, settlements, daylight, captions, rewards and companion transitions. |
| Landing | Passed. Hero interaction, local account choices, guest draft, sample guests, shared-hour drag, confirmation, URL snapshot, reload, weekly grid navigation and keyboard editing, Free Now, FAQ, closing CTA, mobile menu, reduced motion and missing WebGL. |
| Character and plane | Passed. All 13 hit targets were reachable. Exercised the calendar jump, scroll-linked airplane, guest arrival and switching to reduced motion. |
| Workspace | Passed. Two local profiles, date override and reset, private room QR, matching hours, activity vote, event creation, second-person RSVP, offline daylight, checklist, poll, messages, local report download, sticker, expense, settlement, completion and persistent stamp. Also covered pass-and-play matching, bucket list, roulette conversion, friend and Circle consent, group handoff, availability visibility, fictional Secret Plans, Drop-In conversion and mobile navigation. |
| PGlite | Both migrations and 12 grouped checks passed with restricted roles and synthetic identities. Coverage includes stale edits, profile and schedule privacy, one-sided interest, reciprocal matching, participant roles, chat, anonymous polls, expense validation, sharing, invitations, rotation, revocation, ballots and blocking. |
| Account UI fixture | Passed intercepted email request and verification, destination restoration and local navigation. A synthetic shared round verified immutable submission, waiting, aggregate results and the host’s prefilled plan. |

Both landing and dashboard layouts were checked at 1280×720, 1366×768, 1440×900, 1536×864, 1920×1080, 390×844 and 320×700. Reviewed the original and updated hero side by side. The artwork animates and the date changes, so alignment, legibility and control reachability matter more than a pixel-perfect match of a single frame.

A 1440×900 headless Edge timing sample recorded 481 animation-frame intervals over 2,405 ms, with a 5.0 ms median and 5.1 ms 95th percentile. This measures callback timing only. It cannot establish the number of WebGL frames presented on a physical display. Check actual rendering with the browser performance profiler on target hardware, including integrated graphics and a high-DPI display.

## Remaining coverage

- Configure a private Supabase project and verify email delivery, Google OAuth, RLS through the hosted API, separate devices, Realtime recovery and concurrent edits. Follow [BACKEND.md](BACKEND.md).
- Exercise the optional live weather path only on an eligible installation. [WEATHER.md](WEATHER.md) describes the opt-in and its limits. The suite uses deterministic data and the offline daylight calculator.
- Check mobile Safari, Firefox, touch hardware, screen readers and system contrast settings. Current responsive checks use an Edge viewport.
- Review long-lived storage, data retention, chat volume and simultaneous editor scenarios before production deployment. The local checks do not certify production security, availability or frame rate.
