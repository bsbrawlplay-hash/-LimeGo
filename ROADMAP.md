# LimeGo roadmap

The current phase connects the approved landing page to a working social planner. A guest should be able to find a time, choose an activity, bring a group together and keep a memory of the day.

## Current milestones

The table describes implementation scope. [Project status](PROJECT_STATUS.md) tracks open work and [testing](TESTING.md) records what has been exercised.

| Milestone | Current scope | Follow-up |
| --- | --- | --- |
| A · Landing and Limy | Approved composition, animated character, interactive props, branded intro, shoreline and invitation flight | Keep the original hero as the visual reference. Measure motion on more graphics hardware. |
| B · Discovery | 522 activities, Ask Limy, local recommendation rules, swipe voting, pass-and-play rounds and a customizable roulette wheel | Check shared rounds with independent authenticated accounts, including late votes and cancellations. |
| C · Personal planning | Onboarding, illustrated avatar choices, dashboard, profiles, friends, private Circles and time-zone-aware availability | Expand avatar customization and exercise schedules across more time zones. |
| D · Group planning | Guest snapshots, Quick Rooms, temporary availability, Drop-In invitations, fictional Secret Plans demo and event management | Verify invitation revocation, expiry and mutual matching on a configured server with multiple devices. |
| E · Event tools | Conversations, polls, checklists, expenses, savings goals, settlements, directions and calendar export | Exercise simultaneous edits and recovery from interrupted connections. Check optional [weather and daylight](WEATHER.md) behavior for the deployment. |
| F · Memories | Personal and shared bucket lists, passport stamps, summaries, achievements and cosmetic accessories | Refine companion reactions and extend the illustration set using actual event states. |
| G · Account services | Optional Supabase adapter, sign-in UI, migrations, permission checks and shared voting operations | Configure a private test project, verify provider callbacks, access controls and cross-device refresh before a hosted rollout. |
| H · Quality | Logic, browser and database checks, desktop composition and responsive layouts | Continue assistive-technology, browser, performance and physical-device testing. Record limitations alongside results. |

## Preview checklist

- [x] Compare recurring hours in each participant’s time zone.
- [x] Offer a local voting deck and filtered roulette.
- [x] Connect event creation, spending records and passport stamps.
- [x] Produce widescreen and vertical launch films.
- [ ] Verify sign-in, updates and permission changes on independent devices.
- [ ] Test keyboard and screen reader journeys with a broader group.
- [ ] Review the experience of recovering from an interrupted save.

## Next verification work

1. Run the local journeys against a clean build and retain both sample and empty-workspace cases.
2. Validate the configured backend with separate accounts. Test loss of access after blocking, removal, invitation rotation and sign-out. Confirm that unfinished ballots and unreciprocated interests remain private.
3. Review how stale data, offline edits and failed saves are explained. Confirm recovery leaves the user’s last successful changes intact.
4. Review the product with a small group planning a real outing. Use their feedback to prioritize the next changes.

## Exploratory ideas

- **Dedicated mobile design** — revisit one-handed planning, touch selection and small-screen navigation on real devices.
- **Progressive Web App installation** — design installation, offline boundaries and update recovery.
- **Advanced notifications** — add opt-in delivery, quiet hours and controls for each channel.
- **Calendar integrations** — explore optional provider connections alongside the existing calendar file export. Share only the free time a person authorizes.
- **Additional languages** — localize copy, plural forms, dates, currency display and layout.
- **Photo memories** — design private storage, sharing consent, retention and deletion before accepting uploads.
- **Production deployment** — plan a separate authorized release after account, recovery, accessibility and operational checks.

## Future concept · LimeGo Island

Keep this concept for a later phase once the core planner is dependable. The proposed original 3D tropical island would grow as a crew completes adventures. Friends could browse ideas by visiting a palm-lined summer beach, a café, a basketball court, a beach volleyball area, a swimming pool or a miniature airport. Limy and friends’ avatars could gather by a hammock. Shared experiences could unlock decorations at the group’s own pace.

The island remains a design idea. This phase includes no island implementation, payments or streak requirements.
