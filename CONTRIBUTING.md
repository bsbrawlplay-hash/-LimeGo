# Working on LimeGo

Start with [local setup](README.md#getting-started). Use the sample crew for reproductions and switch profiles to check both sides of an invitation. Keep private plans and credentials out of issues and screenshots.

For a bug report, include the route, mode, browser, steps, expected behavior and actual result. Include the selected time zone for scheduling bugs and currency for expense bugs. Never include a private room link. See [Security](SECURITY.md) for sensitive reports.

Before proposing a change, discuss its scope with the maintainer. A project-wide license has not been selected.

- Keep business rules in the relevant domain module. Cover edge cases in a nearby `.test.ts` file.
- Preserve stable activity IDs. Review the server allowlist when changing the catalog.
- For interface changes, check narrow and wide layouts, keyboard access and reduced motion. Include a small before-and-after comparison with fictional data.
- Run `npm test` and `npm run build`. Run `npm run test:backend` for database changes. [Testing](TESTING.md) lists optional browser checks.

Do not include local environment files, generated application bundles, browser state or raw video renders in a pull request.
