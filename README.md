# FreeWhen

FreeWhen is a desktop-first, interactive landing page for a social availability app. All the demos run in the browser. No account, backend, API key, CDN or external asset service is required.

## Run locally

Use Node.js 24 LTS and npm. Install once from this directory.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. On the original Windows machine you can also double-click **Start FreeWhen.cmd**. It uses the installed Node and npm commands or the local fallback in `%LOCALAPPDATA%\FreeWhenTools` for that terminal session. The launcher installs dependencies if Vite is missing. Press Ctrl+C in the server terminal to stop it.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the overlap, calendar date and room link tests with the Node test runner |
| `npm run build` | Check TypeScript and produce the optimized static site in `dist/` |
| `npm run preview` | Serve the existing production build locally |
| `npm run test:browser` | Start a temporary preview of the production build and exercise it in an isolated browser profile |
| `npm run art` | Render both stills and three prop images directly from the 3D models |

The browser test and art exporter use Playwright Core with an installed Edge on Windows or Chrome elsewhere. Override the browser with the `BROWSER_CHANNEL` environment variable. Set `QA_IMAGES=1` for screenshots in `.qa/`. The live WebGL test and art exporter need WebGL 2. The site itself includes fallback artwork.

## Try it

- Click Limy, or focus the character and press Enter. On desktop, scroll down to watch the day calendar become a selectable week.
- Select or drag across the calendar. Press Space to toggle an hour, use the arrow keys to move and hold Shift to extend a selection. The sample week covers next Monday through Sunday, 4–10 PM. Hours are wall-clock values, without time-zone conversion.
- In Free Now, choose an activity and duration, then start or end a status. Your active timer uses session storage. The other people are fictional.
- Select **Find a time** to create a guest room. Choose demo friends, edit anyone’s schedule, confirm a sample plan and reopen it. Only one room is saved per browser origin. Starting a new room replaces the saved one.
- **Copy link** puts an editable snapshot into the URL fragment. Anyone with it can read the names and availability. Shared copies leave the local draft alone and never synchronize. A localhost URL works only on a machine running the site at that address. To use a link across devices, both must be able to reach the same served site. Use fictional data.
- Sign-in is a preview. Confirming a sample plan sends no invitations.

## Source guide

| Path | Responsibility |
| --- | --- |
| `src/App.tsx`, `src/sections/` | Page composition, status controls, guest entry, celebration, FAQ and closing scene |
| `src/styles.css`, `src/components/` | Brand tokens, interface pieces, SVG portraits, scene loading and accessible fallback |
| `src/scene/` | Parametric modeling, custom materials, studio lighting, articulated animation and props |
| `src/motion.ts` | First-visit introduction and GSAP ScrollTrigger choreography |
| `src/planning/schedule.ts` | Pure overlap calculations and sample schedules |
| `src/planning/room.ts` | Local draft storage, validation and snapshot encoding |
| `src/planning/*.tsx` | Accessible HTML grid and guest room flow |
| `scripts/render.*` | Development-only export of transparent WebP artwork |

A match must include the host and at least one friend. FreeWhen compares windows by the number of people attending the entire window, then length, then earliest start. It never merges hours across days or treats changing participants as one group.

The WebGL bundle loads separately. The renderer adapts its pixel ratio and pauses when offscreen, hidden or behind a modal. Reduced motion skips the 3D runtime and scroll choreography. If the browser loses its WebGL context, the matching still replaces the scene.

The character, float, objects, portraits and activity drawings are original procedural or vector artwork. Bricolage Grotesque and Plus Jakarta Sans are bundled locally via Fontsource. Their license files are in `public/licenses/` alongside the Phosphor Icons license.

