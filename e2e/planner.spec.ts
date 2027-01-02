import { expect, Page, test as base } from '@playwright/test';

/**
 * Uses the app the way a person does: only visible text and roles, no knowledge of
 * components or services, so refactoring the code should not require changes here.
 */
const test = base.extend<{ app: void }>({
  app: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(e.message));
      // Everything is self-hosted, the font included
      page.on('request', (r) => {
        const url = new URL(r.url());
        if (url.protocol.startsWith('http') && url.origin !== new URL(baseURL!).origin) problems.push(r.url());
      });
      await page.goto('/');
      await use();
      expect(problems, 'uncaught errors and requests to other sites').toEqual([]);
    },
    { auto: true },
  ],
});

const recipe = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
const allRecipes = (page: Page) => page.getByRole('button', { name: 'Alle retter', exact: true }).click();
const line = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text });

test('combines the chosen recipes into one shopping list', async ({ page }) => {
  await allRecipes(page);
  await expect(page.getByRole('button', { name: /^Se indkøbsliste/ })).toHaveCount(0);
  await recipe(page, 'Lasagne').click();
  await recipe(page, 'Moussaka').click();
  await page.getByRole('button', { name: 'Se indkøbsliste (2)' }).click();

  for (const category of ['Frugt og grønt', 'Køl og frost', 'Kolonial']) {
    await expect(page.getByRole('heading', { name: category })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Brød' })).toHaveCount(0);
  await expect(line(page, 'Hvidløg')).toHaveText(/7 fed/);
  await expect(line(page, 'Hakkede tomater')).toHaveText(/2 dåser/);

  // Lasagne: 1 → 2 → ½
  await page.getByRole('button', { name: /^Lasagne: 4 pers/ }).click();
  await expect(line(page, 'Hvidløg')).toHaveText(/10 fed/);
  await page.getByRole('button', { name: /^Lasagne: 8 pers/ }).click();
  await expect(line(page, 'Hvidløg')).toHaveText(/5,5 fed/);
});

test('keeps the plan after a reload, until a new week starts', async ({ page }) => {
  await allRecipes(page);
  const newWeek = page.getByRole('button', { name: 'Start ny uge' });
  await expect(newWeek).toHaveCount(0);
  await recipe(page, 'Spaghetti med kødsovs').click();
  await page.getByRole('button', { name: 'Se indkøbsliste (1)' }).click();
  await page.reload();
  await expect(line(page, 'Hakket oksekød')).toBeVisible();

  await newWeek.click();
  await expect(recipe(page, 'Spaghetti med kødsovs')).toHaveAttribute('aria-pressed', 'false');

  await recipe(page, 'Lasagne').click();
  await newWeek.click();
  await expect(recipe(page, 'Lasagne')).toHaveAttribute('aria-pressed', 'false');
});

test('shows which day the week started', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T12:00:00'));
  await allRecipes(page);
  await recipe(page, 'Lasagne').click();
  await page.clock.setFixedTime(new Date('2027-01-09T12:00:00'));
  await recipe(page, 'Moussaka').click();
  const started = page.getByText('Startet lørdag 2. januar', { exact: true });
  await expect(started).toBeHidden(); // The ticks show what is chosen here
  await page.getByRole('button', { name: 'På skift' }).click();
  await expect(started).toBeVisible();
  await page.getByRole('button', { name: 'Se indkøbsliste (2)' }).click();
  await expect(started).toBeVisible();
  await page.reload();
  await expect(started).toBeVisible();

  await page.getByRole('button', { name: 'Start ny uge' }).click();
  await expect(started).toHaveCount(0);
  await page.getByRole('button', { name: 'Fortryd' }).click();
  await page.getByRole('button', { name: /^Sprog: dansk/ }).click();
  await page.getByRole('button', { name: 'Take turns' }).click();
  await expect(page.getByText('Started Saturday 2 January', { exact: true })).toBeVisible();
});

test('opens a plan saved before the week had a day', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('meal-planner-plan', '{"screen":"list","chosen":{"lasagne":2}}');
  });
  await page.reload();
  await expect(line(page, 'Hvidløg')).toHaveText(/6 fed/);
  await expect(page.getByText(/^Startet/)).toHaveCount(0);
});

test('copies the list with one item per line, for Reminders', async ({ page, context }) => {
  await allRecipes(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await recipe(page, 'Spaghetti med kødsovs').click();
  await page.getByRole('button', { name: 'Se indkøbsliste (1)' }).click();
  await page.getByRole('button', { name: 'Kopiér listen' }).click();
  await expect(page.getByText('Kopieret.')).toBeVisible();
  const lines = [
    'RETTER',
    'Spaghetti med kødsovs',
    'FRUGT OG GRØNT',
    'Hvidløg: 3 fed',
    'Gulerod: 2 stk',
    'KØL OG FROST',
    'Hakket oksekød: 500 g',
    'KOLONIAL',
    'Cocktailpølser: 1 dåse',
    'Oksebouillon: 10 g',
    'Spaghetti: 250 g',
  ];
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const read = async (type: string) => (await item.getType(type)).text();
    const html = new DOMParser().parseFromString(await read('text/html'), 'text/html');
    return {
      plain: await read('text/plain'),
      formatted: [...html.querySelectorAll('ul > li')].map((li) => li.textContent),
    };
  });
  // Reminders makes separate items only from the formatted list
  expect(copied).toEqual({ plain: lines.join('\n'), formatted: lines });

  // With a link where the recipe is on the web
  await page.getByRole('button', { name: 'Retter', exact: true }).click();
  await recipe(page, 'Lasagne').click();
  await page.getByRole('button', { name: 'Se indkøbsliste (2)' }).click();
  await expect(page.getByRole('link', { name: 'Lasagne' })).toHaveAttribute('href', 'https://mummum.dk/lasagne/');
  await page.getByRole('button', { name: 'Kopiér listen' }).click();
  await expect(page.getByText('Kopieret.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('\nLasagne https://mummum.dk/lasagne/\n');

  // The copy is out of date when the portions change
  await page.getByRole('button', { name: /^Spaghetti med kødsovs: 1 gange/ }).click();
  await expect(page.getByText('Kopieret.')).toHaveCount(0);
});

test('lets people take turns to pick one of three recipes', async ({ page }) => {
  const offers = page.getByRole('button', { name: /(Kylling|Oksekød|Svinekød|Uden kød)$/ });
  await expect(page.getByRole('heading', { name: 'Vælg én ret' })).toBeVisible();
  await expect(offers).toHaveCount(3);
  const before = await offers.allTextContents();
  await page.getByRole('button', { name: 'Vis tre andre' }).click();
  for (const offer of before) await expect(offers.filter({ hasText: offer.trim() })).toHaveCount(0);
  await expect(offers).toHaveCount(3);

  await offers.first().click();
  await expect(page.getByRole('button', { name: 'Se indkøbsliste (1)' })).toBeEnabled();
  await offers.first().click();
  await page.getByRole('button', { name: 'Se indkøbsliste (2)' }).click();
  await page.getByRole('button', { name: /^Fjern / }).first().click();
  await page.getByRole('button', { name: 'Retter', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Se indkøbsliste (1)' })).toBeEnabled();
});

test('shows what is chosen on the page while taking turns', async ({ page }) => {
  const week = page.getByRole('heading', { name: 'Denne uge' });
  const remove = page.getByRole('button', { name: /^Fjern / });
  await expect(week).toHaveCount(0);
  const offers = page.getByRole('button', { name: /(Kylling|Oksekød|Svinekød|Uden kød)$/ });
  await offers.first().click();
  await offers.first().click();
  await expect(week).toBeVisible();
  await expect(remove).toHaveCount(2);

  // The list has ticks instead
  await allRecipes(page);
  await expect(week).toHaveCount(0);
  await page.getByRole('button', { name: 'På skift' }).click();

  await remove.first().press('Enter');
  await expect(remove).toHaveCount(1);
  await expect(remove).toBeFocused();
  await remove.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(week).toHaveCount(0);
  await page.getByRole('button', { name: 'Fortryd' }).click();
  await expect(remove).toHaveCount(1);
});

test('lets people vote and pick what most of them want', async ({ page }) => {
  await page.getByRole('button', { name: 'Stem', exact: true }).click();
  await page.getByRole('button', { name: '2', exact: true }).click();
  for (const person of [1, 2]) {
    if (person === 2) await page.getByRole('button', { name: 'Jeg er klar' }).click();
    await expect(page.getByRole('heading', { name: `Person ${person} af 2` })).toBeVisible();
    for (let n = 1; n <= 8; n++) {
      await expect(page.getByText(`Ret ${n} af 8`)).toBeVisible();
      await page.getByRole('button', { name: n === 5 ? 'Ja' : 'Nej', exact: true }).click();
    }
  }
  await expect(page.getByRole('heading', { name: 'Det har I lyst til' })).toBeVisible();
  const results = page.getByRole('group', { name: 'Opskrifter' }).getByRole('button');
  await expect(results).toHaveCount(8);
  await expect(results.first()).toHaveText(/2 af 2/);
  await results.first().click();
  await expect(page.getByRole('button', { name: 'Se indkøbsliste (1)' })).toBeEnabled();
  await expect(page.getByRole('heading', { name: 'Denne uge' })).toBeVisible();
});

test('hands the phone over between voters, and can stop a vote', async ({ page }) => {
  const title = (name: string) => page.getByRole('heading', { level: 1, name });
  const yes = page.getByRole('button', { name: 'Ja', exact: true });
  const ready = page.getByRole('button', { name: 'Jeg er klar' });
  const stop = page.getByRole('button', { name: 'Stop afstemningen' });
  const undo = page.getByRole('button', { name: 'Fortryd' });
  await page.getByRole('button', { name: 'Stem', exact: true }).click();
  await page.getByRole('button', { name: '2', exact: true }).click();
  for (let n = 1; n < 8; n++) {
    await expect(page.getByText(`Ret ${n} af 8`)).toBeVisible();
    await yes.click();
  }

  // A double tap on the last answer stays at the handover
  await expect(page.getByText('Ret 8 af 8')).toBeVisible();
  await yes.dblclick();
  await expect(title('Giv telefonen til person 2')).toBeFocused();
  await expect(page.getByText('Person 1 er færdig.')).toBeVisible();
  await page.reload();
  await expect(title('Giv telefonen til person 2')).toBeVisible();

  await ready.press('Enter');
  await expect(title('Person 2 af 2')).toBeFocused();
  await expect(undo).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Ret 1 af 8')).toBeVisible();

  await stop.press('Enter');
  await expect(title('Hvor mange stemmer?')).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('Afstemning ryddet');
  await undo.click();
  await expect(title('Person 2 af 2')).toBeVisible();
});

test('can undo a pick, a new week and a vote', async ({ page }) => {
  const undo = page.getByRole('button', { name: 'Fortryd' });
  const offers = page.getByRole('button', { name: /(Kylling|Oksekød|Svinekød|Uden kød)$/ });
  const before = await offers.allTextContents();
  await offers.first().click();
  await expect(page.getByRole('status')).toHaveText(/tilføjet$/);
  await undo.click();
  await expect(page.getByRole('status')).toHaveText('Fortrudt');
  await expect(undo).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Se indkøbsliste/ })).toHaveCount(0);
  expect(await offers.allTextContents()).toEqual(before);

  await allRecipes(page);
  await recipe(page, 'Lasagne').click();
  await page.getByRole('button', { name: 'Se indkøbsliste (1)' }).click();
  await page.getByRole('button', { name: /^Lasagne: 4 pers/ }).click();
  await page.getByRole('button', { name: 'Start ny uge' }).click();
  await undo.click();
  await page.getByRole('button', { name: 'Se indkøbsliste (1)' }).click();
  await expect(page.getByRole('button', { name: /^Lasagne: 8 pers/ })).toBeVisible();
  await page.getByRole('button', { name: 'Retter', exact: true }).click();

  await page.getByRole('button', { name: 'Stem', exact: true }).click();
  await page.getByRole('button', { name: '2', exact: true }).click();
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  await expect(page.getByText('Ret 2 af 8')).toBeVisible();
  await undo.click();
  await expect(page.getByText('Ret 1 af 8')).toBeVisible();
});

test('switches to English and remembers it', async ({ page }) => {
  await allRecipes(page);
  await recipe(page, 'Kokossuppe').click();
  await expect(page).toHaveTitle('Madplanlægger');
  await page.getByRole('button', { name: /^Sprog: dansk/ }).click();
  await expect(page).toHaveTitle('Meal Planner');
  await page.reload();
  await expect(recipe(page, 'Coconut soup')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'See shopping list (1)' }).click();
  await expect(line(page, 'Kidney beans')).toHaveText(/1 pack/);
});

test('goes back from the list with the Back button of the browser', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/');
  await page.getByRole('button', { name: 'Alle retter', exact: true }).click();
  await page.getByRole('button', { name: /^Lasagne/ }).click();
  const toList = page.getByRole('button', { name: /^Se indkøbsliste/ });
  const list = page.getByRole('heading', { level: 1, name: 'Indkøb' });

  await toList.click();
  await expect(list).toBeVisible();
  await page.goBack();
  await expect(toList).toBeVisible();

  // Also after a reload
  await toList.click();
  await expect(list).toBeVisible();
  await page.reload();
  await expect(list).toBeVisible();
  await page.goBack();
  await expect(toList).toBeVisible();

  // The app's own button doesn't leave an extra step behind
  await toList.click();
  await page.getByRole('button', { name: 'Retter', exact: true }).click();
  await expect(toList).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});
