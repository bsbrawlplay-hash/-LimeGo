# LimeGo Public Preview

**Less planning. More living.** Start with a group of fictional friends, find the hours they share and turn an idea into a plan.

[![Watch the LimeGo trailer](https://github.com/bsbrawlplay-hash/-LimeGo/raw/v0.1.0/docs/assets/trailer/watch.png)](https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Trailer-1080p.mp4)

[Watch the 35-second trailer](https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Trailer-1080p.mp4) · [Vertical edit](https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Trailer-Vertical.mp4) · [Editable Remotion project](https://github.com/bsbrawlplay-hash/-LimeGo/releases/download/v0.1.0/LimeGo-Remotion-Source.zip)

## What to try

1. Compare friends’ hours in Availability, then filter 522 activities by group size, time and budget.
2. Take turns voting in Vibe Match or spin Adventure Roulette.
3. Create an event, collect RSVPs, share a checklist and track expenses and savings.
4. Complete an outing and find its stamp in the Memory Passport.

| Shared time | Memory Passport |
| --- | --- |
| ![Weekly calendar](https://github.com/bsbrawlplay-hash/-LimeGo/raw/v0.1.0/docs/assets/screenshots/calendar.webp) | ![Passport stamps](https://github.com/bsbrawlplay-hash/-LimeGo/raw/v0.1.0/docs/assets/screenshots/passport.webp) |

## Run the preview with Node.js 24

```sh
git clone --branch v0.1.0 https://github.com/bsbrawlplay-hash/-LimeGo.git LimeGo
cd LimeGo
npm ci
npm run dev
```

Append `/app?demo=1` to the address printed by Vite. No credentials are needed. There is no verified public deployment yet.

## Limits and next steps

Local profiles share a browser. Expenses and savings are records only. Ask Limy uses local rules by default. The optional browser model requires a compatible installation. Hosted Supabase sign-in and cross-device updates still need testing with separate accounts.

Next steps include checking access revocation, conflicting edits, keyboard navigation and touch layouts. See the [roadmap](https://github.com/bsbrawlplay-hash/-LimeGo/blob/v0.1.0/ROADMAP.md).
