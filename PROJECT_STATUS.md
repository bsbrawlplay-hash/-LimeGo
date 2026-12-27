# FreeWhen development status

## Recovery and scope
The approved landing page is preserved at Git tag `approved-phase-1` (05e959c). This folder had no prior Git metadata or project status file. The existing React, TypeScript, Vite, Three.js, React Three Fiber, Phosphor and GSAP stack remains in place. Original screen captures are retained locally in `.qa/baseline/`.

## A · Landing and character
The original character rig is extended with gesture states, interactive props, local date digits, motion preferences, intro and a scroll-driven invitation flight. The hero and guest journey passed desktop and mobile checks before integration.

## B–G · Integrated
The catalog, swipe deck, wheel, profiles, scheduling, social tools, rooms, events, bucket lists and passport are integrated into the original Vite application. Start with /app and choose a personal profile or the isolated sample crew. Core journeys and reload passed in Edge. Two SQL migrations and the optional adapter are present. Local policy checks use PGlite. No external Supabase project or deployment is configured.

## H · Verification
Finish verifying the latest shared round, daylight and companion updates. Rerun npm run build, npm test, npm run test:browser, npm run test:workspace, npm run test:backend and node tests/auth.mjs. Record results and remaining limitations in TESTING.md.
