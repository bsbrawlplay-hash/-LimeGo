# Artwork and production notes

## LimeGo materials

- [Brand files](../public) include the light and dark wordmarks. The [design guide](../DESIGN_SYSTEM.md) records the palette, typography, spacing and motion choices.
- [Limy's rig](../src/scene) uses Three.js and React Three Fiber. [The airplane](../src/journey/plane.ts) has a separate orthographic scene. Run `npm run art` to regenerate the landing renders using an installed browser.
- [The miniature studio](../scripts/miniatures/studio.py) renders activity artwork in Blender 5. Run `blender -b --factory-startup --python scripts/miniatures/studio.py -- pizza` to render one example. The [mapping](../src/discovery/toys.ts) lets related ideas share a model.
- [The gallery](assets/screenshots) uses the production build in an isolated browser at 1440 × 900. The people, events and amounts are fixtures. The header, trailer poster, palette and [social card](assets/branding/social-preview.png) reuse the project's own artwork.
- The [release](https://github.com/bsbrawlplay-hash/-LimeGo/releases/tag/v0.1.0) carries the film and its editable Remotion project. The motion graphics combine demo captures with animated interface reconstructions. OpenAI Sound generated the instrumental. The production script extends a phrase to fit the final cut and synthesizes the sound effects. The trailer uses “Weekend Explorer” for the in-app Travel Crew emblem.

## Third-party material

Bricolage Grotesque and Plus Jakarta Sans are served locally through Fontsource. See the bundled notices for [Bricolage Grotesque](../public/licenses/bricolage-grotesque.txt), [Plus Jakarta Sans](../public/licenses/plus-jakarta-sans.txt) and [Phosphor Icons](../public/licenses/phosphor.txt). Dependency versions are locked in [package-lock.json](../package-lock.json). Each dependency retains its own terms.

See [Weather](../WEATHER.md) for attribution to NOAA, Open-Meteo and GeoNames. Online forecasts are optional.

## Permissions

The repository has no project-wide software license. No separate reuse license has been provided for the LimeGo name, logo, Limy, 3D models, illustrations or promotional film. Contact the [maintainer](https://github.com/bsbrawlplay-hash) about reuse. The third-party notices apply to their respective materials.
