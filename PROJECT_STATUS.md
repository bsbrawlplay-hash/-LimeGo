# LimeGo project status

The React and Vite app runs locally via **Start LimeGo.cmd** or `npm run dev`. Try [Discover with sample profiles](http://127.0.0.1:5173/app/discover?demo=1). Existing profile keys, deep links, event identifiers and stored records are preserved.

- The LimeGo brand, six-section navigation, dashboard, Quick Plan, Discover, Ask Limy, Vibe Match, expense summaries and shared savings tracker are integrated. Savings are records only.
- The 522 activities use stable IDs and shared, pre-rendered clay artwork. The 73 transparent WebPs include the savings pig. Source models live in [scripts/miniatures](scripts/miniatures). The suitcase, drink and star use transparent PNG exports from the original 3D models.
- The production build, TypeScript, focused tests and in-memory database checks passed. The latest changes add sculpted sneakers to both Limy poses, center the landing duration selector and refine 18 illustrations. The scene and activity checks passed. Browser checks covered Quick Plan, savings, artwork transparency and wheel selection.

## Remaining limits

Local profiles share one browser. Hosted authentication and cross-device behavior still need verification on an authorized Supabase project. Apply pending migrations in order, including the catalog and savings updates in [BACKEND.md](BACKEND.md). No remote deployment or database changes were made.

Ask Limy runs locally with rules by default. The optional on-device model requires a compatible, already-installed model. Its integration was tested with simulated APIs. No weights were downloaded.

The reported black rectangles around the original suitcase and star could not be reproduced in Edge. Replacement PNGs were checked against contrasting backgrounds and at multiple angles. The previous activity renders had measurable alpha at the image borders. All new renders have clear borders.
