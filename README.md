# Meal Planner

Pick the meals you want to cook and get one combined shopping list. In Danish
(as *Madplanlægger*) and English.

- 27 recipes. Ingredients shared by several of them are added up to one line
- Choose together: take turns, vote, or pick from the whole list
- Make a double or half portion of each meal
- Copy the list into Apple Reminders, where each line becomes an item to tick off,
  with links to the recipes at the top
- The plan is saved in the browser. There are no accounts and no server

It is a rewrite of [Madplanlaegger](https://github.com/Rosenkrands/Madplanlaegger).

## Getting started

```bash
npm install
npm start          # http://localhost:4200
```

Or with Docker: `docker compose -f docker-compose.dev.yml up`

## Tests

```bash
npm test                          # unit tests
npx playwright install chromium   # once
npm run e2e                       # end-to-end tests
```

## Adding a recipe

Add it to [`src/assets/data/recipes.json`](src/assets/data/recipes.json):

```json
{
  "id": "coconut-soup",
  "name": { "da": "Kokossuppe", "en": "Coconut soup" },
  "main": "meatless",
  "source": "HelloFresh",
  "url": "https://www.hellofresh.dk/recipes/kokossuppe-61a77d951fbf0e7afe6f8029",
  "ingredients": { "sweet-potato": 450, "lime": 1 }
}
```

`main` is `chicken`, `beef`, `pork` or `meatless`. Leave out `source` for the family's own
recipes, and `url` if the recipe isn't on the web.

Add `"servings"` if you know how many people the amounts here feed. If they have been scaled,
that isn't the number in the source. Without it the app shows ×1 instead.

The keys under `ingredients` are ids from
[`ingredients.json`](src/assets/data/ingredients.json), which decides the unit and the
category. Add missing ones there. `npm test` checks that everything fits together.

## Deployment

Merging to `main` releases to [meal-planner.kaptajnkasper.net](https://meal-planner.kaptajnkasper.net)
automatically. See [docs/architecture.md](docs/architecture.md).
