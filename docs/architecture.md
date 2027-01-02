# How the Meal Planner is built and hosted

## At a glance

You pick the meals you want to cook, and the Meal Planner adds up the ingredients to one
shopping list. It is a website that runs entirely in the browser: there are no user
accounts, no database and no server-side code. It makes no requests to other sites.

```mermaid
flowchart TB
    browser["<b>Browser</b><br/>Runs the whole app (Angular)<br/>Keeps the plan and language on the device"]
    subgraph server["One Hetzner server with Docker"]
        caddy["<b>Caddy</b><br/>Handles HTTPS and sends each address to the right copy"]
        dev["<b>dev</b><br/>For trying out a change<br/>Password required"]
        preprod["<b>preprod</b><br/>Last stop before prod<br/>Password required"]
        prod["<b>prod</b><br/>The real app<br/>Open to everyone"]
    end
    github["<b>GitHub</b><br/>Tests every change, builds the app and releases it"]

    browser -->|asks for the app's files| caddy
    caddy --> dev & preprod & prod
    github -->|new versions| server
```

## Inside the app

There are two screens, one for picking recipes and one for the shopping list. They hold
almost no logic. The HTML is the same at every window size; from 900 px,
CSS puts the lists in two columns and the chosen meals and main buttons in a pane beside
them. In narrower windows the chosen meals come after the choices, and the main button is in
a bar at the bottom, which stays in view when the window is at least 600 px tall.

| Part | What it does |
|---|---|
| `PlanService` | Knows the chosen recipes, adds up the list and remembers the plan and the day it was started |
| `ChooseService` | Helps a family agree: three recipes to pick from in turn, or a vote, where the phone is handed from one to the next. Can undo the last change, until the page is reloaded |
| `LanguageService` | Danish or English |
| `ClipboardService` | Copies the list as formatted text, which Reminders needs to make one item per line |
| `StorageService` | Saves to the browser |
| Recipe data | Two JSON files, built into the app |

- **Adding up works because each ingredient has one unit**, set in `ingredients.json`.
  Recipes only give an amount.
- **The app's job ends when the list is copied.** It is pasted into a shared list in Apple
  Reminders, which makes one item per line. Checking the cupboards, adding other groceries
  and ticking off happen there, so the app has none of it.
- **The plan stays on the device.** It doesn't follow you to another phone.

The first recipes were converted from the spreadsheet in the original
[Madplanlaegger](https://github.com/Rosenkrands/Madplanlaegger). The JSON files are now
the source.

## Hosting and releases

The app is hosted and released like the Map Guesser Game, whose
[architecture document](https://github.com/Kaptajn-Kasper/map-guesser-game/blob/main/docs/architecture.md)
describes it in more detail. In short:

1. **Pull request:** GitHub runs the unit tests, builds the container, and uses the app in
   a real browser against that container.
2. **Merge to `main`:** GitHub builds the container again and releases it to dev, then
   preprod, then prod, with no manual approval.
3. **Health check:** each step waits until the new container serves its start page. If it
   doesn't, the previous version is restored and the release stops there.

The addresses and the container's limits are in `apps/meal-planner/` in the
[infrastructure](https://github.com/Kaptajn-Kasper/infrastructure) repository.
