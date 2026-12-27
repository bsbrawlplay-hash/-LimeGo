# FreeWhen development status

## Recovery and scope
The approved landing page is preserved at Git tag `approved-phase-1` (05e959c). This folder had no prior Git metadata or project status file. The existing React, TypeScript, Vite, Three.js, React Three Fiber, Phosphor and GSAP stack remains in place. Original screen captures are retained locally in `.qa/baseline/`.

## A · Landing and character
The original character rig is extended with gesture states, interactive props, local date digits, motion preferences, intro and a scroll-driven invitation flight. The hero and guest journey passed desktop and mobile checks before integration.

## B–G · Integration in progress
Activity catalog, swipe voting, wheel, profiles, social tools, schedule matching and the event module are present. Next step is to connect the application routes, then finish Quick Rooms, memories and optional cloud mode. Keep sample and real data separate. Supabase has no configured credentials. Do not deploy publicly.

## H · Verification
Rerun builds, all logic tests, both browser journeys and migration tests before delivery. Save coverage details in TESTING.md.
