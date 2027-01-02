# Meal Planner

Angular app: pick recipes, get one combined shopping list. Built and deployed by the
shared pipeline in the [infrastructure](https://github.com/Kaptajn-Kasper/infrastructure)
repo. Modelled on [map-guesser-game](https://github.com/Kaptajn-Kasper/map-guesser-game).

## Repository structure

- `docs/architecture.md` — how the app is built and hosted, for outsiders; update it when a change makes it wrong
- `src/app/screens/` — `pick` (choose recipes) and `list` (shopping list); almost no logic
- `src/app/services/plan.service.ts` — chosen recipes and the combined list; saved in the browser
- `src/app/services/choose.service.ts` — taking turns and voting on recipes, and undoing the last change; saved in the browser
- `src/app/back-button.ts` — makes the browser's Back go back inside the app; the same file in meal-planner, map-guesser-game and home-keeper
- `src/app/focus.ts` — moves the keyboard on when a pressed button disappears
- `src/app/undo-line/` — says what just changed, with Undo; in the bottom bar or side pane of both screens
- `src/assets/data/` — recipes and ingredients, bundled into the app
- `src/icons/` — the app's own icon. `icon.svg` is the full drawing, also rendered as `apple-touch-icon.png` (no rounded corners); `favicon.svg` is simplified for small sizes, also rendered as `favicon.ico`
- `src/assets/i18n/` — Danish and English texts, including units and categories
- `src/styles/controls.scss` — layout, buttons and rows shared by the screens
- `e2e/` — Playwright regression tests; `layout.spec.ts` checks small phone, landscape and desktop
- `Dockerfile` — multi-stage build: Node build, then `nginx-unprivileged` serving on port 8080
- `.github/workflows/ci.yml` — PR checks; the gate before an automatic prod deploy
- `.github/workflows/pipeline.yml` — calls the infrastructure repo's reusable pipeline

## Conventions

- Neutral look, not the game's: colours only through the `--kk-color-*` role tokens, so dark mode (follows the system) and a new theme in the brand package work. CI checks this. Use them in the pairs listed in brand-identity's `check-contrast.mjs`. No shadows.
- One HTML for every window size, in reading order; CSS does the moving. From 900 px the bottom bar becomes a pane at the side (`.side-pane`, whose parts are otherwise just part of the page); `.wide-only` and `.narrow-only` hide what the other layout has. The bottom bar stays in view only when the window is at least 600 px tall. When a pressed button disappears, move focus to what comes next (`focus.ts`).
- The list is copied to Apple Reminders and ticked off there. It must be copied as formatted text (HTML): Reminders makes one big item of plain text. It drops indentation, so category names are in capitals.
- An ingredient has one unit, used by every recipe, so amounts can be added up.
- Recipe and ingredient ids are saved in people's browsers: don't rename them.
- Brand colours, type, spacing and the font come from `@kaptajn-kasper/brand`, wired up in `angular.json`.
  Don't copy them into this repo. Upgrade by hand: `npm install` the newer
  [brand-identity release](https://github.com/Kaptajn-Kasper/brand-identity/releases) URL.
- No requests to other sites: fonts and icons are self-hosted. The e2e tests check this.

## Deployment

Do not deploy manually. **Merging a PR ships it to prod**, via dev and preprod, with no
manual approval. Every PR must pass `ci.yml` first. Run the `pipeline` workflow manually
from another branch to deploy that branch to dev.

The compose file and hostnames live in the infrastructure repo (`apps/meal-planner/`).

## Tests

- `npm test` — unit tests, including checks of the recipe data
- `npm run e2e` — end-to-end tests against the dev server, or against `BASE_URL` if set.
  They use only visible text and roles: a refactor should pass them unchanged.

## URLs

| Environment | URL |
|-------------|-----|
| Prod | `https://meal-planner.kaptajnkasper.net` |
| Preprod | `https://meal-planner-preprod.kaptajnkasper.net` (basic auth) |
| Dev | `https://meal-planner-dev.kaptajnkasper.net` (basic auth) |

## Container constraints

The image runs with a read-only rootfs, no capabilities and a non-root user. It
must listen on 8080 and may only write to `/tmp`. It needs no runtime config.
