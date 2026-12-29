# LimeGo design system

The [original landing page](https://github.com/bsbrawlplay-hash/-LimeGo/tree/05e959c) established the composition. The first screen should feel like an invitation from a friend. Preserve the cream canvas, the smiling lime and wordmark, the two-line headline “Less planning. More living.” and the hand-drawn orange underline. Keep Limy floating to the right, with room for the leaf, calendar, star, drink and bubbles. The yellow shoreline marks the transition to availability.

## Palette

![LimeGo typography and eight interface colors](docs/assets/branding/palette.png)

Use the CSS variables in [src/styles.css](src/styles.css). Pair the light summer colors with forest text. Use soft white for text on forest.

| Color | Variable | Value | Typical use |
| --- | --- | --- | --- |
| Coconut Cream | `--cream` | `#F8F7EF` | Hero, workspace canvas, field backgrounds |
| Deep Forest | `--forest` | `#153C2E` | Text, outlines, Free Now, selected hours |
| Electric Lime | `--lime` | `#C1FA4C` | Primary actions, current route, match celebration |
| Tangerine Orange | `--orange` | `#FF7139` | Wordmark dot, underline, sunglasses, flight details |
| Lemon Sorbet | `--lemon` | `#FFE580` | Availability section, welcome panel, best windows |
| Lagoon Blue | `--blue` | `#83DCF5` | Vibe Match and illustrated shortcuts |
| Palm Green | `--palm` | `#38C87A` | Availability and outdoor artwork |
| Sunset Peach | `--peach` | `#FFB795` | Guest planning and lighter roulette background |
| Soft White | `--white` | `#FFFDF8` | Cards, sheets and reversed labels |

## Typography and layout

Both variable fonts load locally through Fontsource in [src/main.tsx](src/main.tsx). Use **Bricolage Grotesque** at weight 800 for display text and the wordmark. Use **Plus Jakarta Sans** for body text, labels, times and controls.

| Element | Desktop size | Treatment |
| --- | --- | --- |
| Hero heading | `clamp(67px, 7.35vw, 133px)` | Line height 0.99, optical size 38, tracking −0.028em |
| Landing section heading | `clamp(60px, 6.1vw, 110px)` | Line height 0.95, optical size 56 |
| App page heading | `clamp(42px, 4vw, 72px)` | Tight leading, wrap long names and titles |
| App panel heading | `clamp(26px, 2.05vw, 38px)` | Line height 1.08 |
| App body and inputs | 16px | Sentence case, body line height 1.55 |
| App section label | 12px | Uppercase, tracking 0.13em |

The desktop landing wrapper uses 88% of the viewport up to 1,584px. Alternate artwork and copy across sections. Retain the original hero spacing and the generous section rhythm from `--section-space`. The navigation folds at 920px. In the app, the sidebar folds at 980px and panels stack on small screens. Use [platform.css](src/app/platform.css) for the app’s fluid gaps, padding and breakpoints.

## Components

| Need | Reuse | Design rule |
| --- | --- | --- |
| Branding | [Brand, Action, Sun and Underline](src/components/Brand.tsx) | Keep the lime, leaf and orange dot together. Use a short verb and one directional arrow on the main landing action. |
| Navigation | [Route, Heading and CardLink](src/app/ui.tsx) | Use real links for destinations. Pair the active route color with `aria-current` and a filled icon. |
| Actions | [Button, Modal and Confirm](src/app/ui.tsx) | Prefer lime for the main action, soft tones for alternatives and a clearly named confirmation for destructive changes. Keep Escape available. |
| People and invitations | [Avatar](src/components/Avatar.tsx), [People and Share](src/app/ui.tsx) | Pair portraits with names. Explain who can open a link and whether it is a copy, a browser-local room or an account invitation. |
| Planning | [Calendar](src/time/Calendar.tsx), [Panel and Empty](src/app/ui.tsx) | Pair color with checks and counts. Show the time zone. Explain empty results and offer a useful next step. |
| Activities | [Artwork](src/discovery/Art.tsx) and [shared controls](src/discovery/Shared.tsx) | Keep the illustrated focal point clear of cost labels. Include duration, group size and estimated cost. Offer buttons and keyboard input alongside gestures. |
| Events and memories | [Event covers](src/events/Cover.tsx), [stickers](src/events/Sticker.tsx) and [stamps](src/memories/Stamp.tsx) | Use original illustrations and Phosphor controls. Reserve celebration for real outcomes in the current workspace. |

Keep the 32px landing corner radius, rounded app panels and pill actions. Give primary app buttons at least 45px of height. Keep secondary controls legible against their panel and preserve visible keyboard focus. Use a short, explicit error when a save fails. Label sample data, estimates and offline behavior wherever they affect a decision.

## Motion and illustration

- The landing page uses [GSAP choreography](src/motion.ts) for a brief first visit, section reveals and the match sequence. Input skips the intro. Direct section links should open without waiting.
- Start with the 200ms `--quick` and 550ms `--flow` tokens. Use `--ease` for entrances and `--spring` for small tactile changes. Keep pointer attraction subtle. The button must remain easy to click.
- [Limy’s gesture controller](src/scene/behavior.ts) gives one body gesture priority at a time. Preserve the original orange sunglasses, white sneakers and striped float. Add reactions through the controller and accessible [hotspots](src/scene/Hotspots.tsx).
- [Artwork](src/components/Artwork.tsx) lazy-loads the articulated 3D scene and uses a rendered poster for reduced motion or missing WebGL. The [in-app companion](src/memories/CompanionLook.tsx) uses lightweight rendered poses with illustrated accessories. Match the existing artboard when positioning them.
- [The airplane](src/journey/Journey.tsx) follows the scroll position in the gutters, then folds into the invitation. Keep decorative flight paths clear of text, buttons and availability cells. Preserve normal scrolling.
- Respect device motion preferences and the app’s companion, movement and sound controls. Keep sound off by default and restrict it to intentional interactions. Avoid work in hidden scenes and release observers, timers and animation loops on unmount.

## Review a change

Compare the hero with the approved reference at 1280×720, 1366×768, 1440×900, 1536×864 and 1920×1080. Check the headline breaks, CTA positions, character silhouette and wave edge. Check 390px and 320px for overflow and usable menus. Repeat the main interaction with keyboard input, reduced motion and WebGL unavailable. See [TESTING.md](TESTING.md) for commands and verification scope.
