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
const line = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text });

test('combines the chosen recipes into one shopping list', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Vælg en ret' })).toBeDisabled();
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
  await page.getByRole('button', { name: /^Lasagne: 1 gange/ }).click();
  await expect(line(page, 'Hvidløg')).toHaveText(/10 fed/);
  await page.getByRole('button', { name: /^Lasagne: 2 gange/ }).click();
  await expect(line(page, 'Hvidløg')).toHaveText(/5,5 fed/);
});

test('keeps the plan and the ticked items after a reload', async ({ page }) => {
  await recipe(page, 'Spaghetti med kødsovs').click();
  await page.getByRole('button', { name: 'Se indkøbsliste (1)' }).click();
  await expect(page.getByText('6 mangler')).toBeVisible();
  await page.getByRole('checkbox', { name: /^Spaghetti/ }).check();
  await expect(page.getByText('5 mangler')).toBeVisible();

  await page.reload();
  await expect(page.getByText('5 mangler')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /^Spaghetti/ })).toBeChecked();
  while (await page.getByRole('checkbox', { checked: false }).count()) {
    await page.getByRole('checkbox', { checked: false }).first().check();
  }
  await expect(page.getByText('Alt er købt!')).toBeVisible();

  await page.getByRole('button', { name: 'Start forfra' }).click();
  await expect(recipe(page, 'Spaghetti med kødsovs')).toHaveAttribute('aria-pressed', 'false');
});

test('copies what is left to buy where there is no share menu', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await recipe(page, 'Spaghetti med kødsovs').click();
  await page.getByRole('button', { name: 'Se indkøbsliste (1)' }).click();
  await page.getByRole('checkbox', { name: /^Hakket oksekød/ }).check();
  await page.getByRole('button', { name: 'Del listen' }).click();
  await expect(page.getByText('Listen er kopieret')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    [
      'Frugt og grønt',
      '- Hvidløg: 3 fed',
      '- Gulerod: 2 stk',
      '',
      'Kolonial',
      '- Cocktailpølser: 1 dåse',
      '- Oksebouillon: 10 g',
      '- Spaghetti: 250 g',
    ].join('\n')
  );
});

test('switches to English and remembers it', async ({ page }) => {
  await recipe(page, 'Kokossuppe').click();
  await page.getByRole('button', { name: /^Sprog: dansk/ }).click();
  await page.reload();
  await expect(recipe(page, 'Coconut soup')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'See shopping list (1)' }).click();
  await expect(line(page, 'Kidney beans')).toHaveText(/1 pack/);
});
