import { expect, Page, test } from '@playwright/test';

/** The layout at the sizes the other tests don't use. Like them, only visible text and roles. */

const toList = (page: Page) => page.getByRole('button', { name: /^Se indkøbsliste/ });

const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

/** In view, and not behind something else. */
const reachable = (page: Page) =>
  page.evaluate(() => {
    const box = document.activeElement!.getBoundingClientRect();
    return [box.top + 2, box.bottom - 2].every((y) =>
      document.activeElement!.contains(document.elementFromPoint(box.left + box.width / 2, y))
    );
  });

for (const [width, height] of [
  [360, 640],
  [844, 390],
  [900, 700],
  [1024, 768],
  [1440, 900],
]) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height } });
    const tall = height >= 600;

    test('shows the main buttons and recipes', async ({ page }) => {
      await page.goto('/');
      const offers = page.getByRole('button', { name: /(Kylling|Oksekød|Svinekød|Uden kød)$/ });
      await expect(offers.first()).toBeInViewport({ ratio: 0.5 });
      await noSidewaysScroll(page);

      await page.getByRole('button', { name: 'Alle retter', exact: true }).click();
      for (const name of [/^Lasagne/, /^Moussaka/, /^Kokossuppe/, /^Tarteletter/]) {
        await page.getByRole('button', { name }).click();
      }
      await page.evaluate(() => scrollTo(0, 0));
      await expect(page.getByRole('button', { name: /(HelloFresh|Mummum\.dk|Familien)$/ }).first()).toBeInViewport({ ratio: 1 });
      if (!tall) await toList(page).scrollIntoViewIfNeeded();
      await expect(toList(page)).toBeInViewport({ ratio: 1 });
      await noSidewaysScroll(page);

      await toList(page).click();
      const copy = page.getByRole('button', { name: 'Kopiér listen' });
      if (!tall) await copy.scrollIntoViewIfNeeded();
      await expect(copy).toBeInViewport({ ratio: 1 });
      await noSidewaysScroll(page);
    });

    test('works with the keyboard without losing focus', async ({ page }) => {
      await page.goto('/');
      const title = (name: string) => page.getByRole('heading', { level: 1, name });
      const offers = page.getByRole('button', { name: /(Kylling|Oksekød|Svinekød|Uden kød)$/ });
      await offers.first().press('Enter');
      await expect(title('Vælg én ret')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(offers.first()).toBeFocused();

      await page.getByRole('button', { name: 'Alle retter', exact: true }).focus();
      await page.keyboard.press('Enter');
      const recipes = await page.getByRole('button', { name: /(HelloFresh|Mummum\.dk|Familien)$/ }).count();
      for (let i = 0; i < recipes; i++) {
        await page.keyboard.press('Tab');
        expect(await reachable(page), `recipe ${i + 1} is covered`).toBe(true);
      }

      await page.getByRole('button', { name: 'Start ny uge' }).press('Enter');
      await expect(title('Hvad skal vi spise?')).toBeFocused();
      await page.getByRole('button', { name: 'Fortryd' }).press('Enter');
      await expect(page.getByText('Fortrudt')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(toList(page)).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(title('Indkøb')).toBeFocused();

      await page.getByRole('button', { name: /^Fjern / }).press('Enter');
      await expect(title('Hvad skal vi spise?')).toBeFocused();
    });

    if (width < 900) return;

    test('keeps this week beside the recipes and the shopping list', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Alle retter', exact: true }).click();
      const recipes = page.getByRole('button', { name: /(HelloFresh|Mummum\.dk|Familien)$/ });
      for (let i = 0; i < 14; i++) await recipes.nth(i).click();
      const end = () => page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const newWeek = page.getByRole('button', { name: 'Start ny uge' });
      await page.evaluate(() => scrollTo(0, 0));
      await expect(newWeek).toBeInViewport({ ratio: 1 });
      await end();
      await expect(page.getByRole('heading', { name: 'Denne uge' })).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('button', { name: 'Fortryd' })).toBeInViewport({ ratio: 1 });
      await expect(toList(page)).toBeInViewport({ ratio: 1 });
      await expect(newWeek).toHaveCount(1);
      await expect(newWeek).toBeInViewport({ ratio: 1 });

      // Every meal can be reached, also those that are scrolled out of the pane
      const remove = page.getByRole('button', { name: /^Fjern / });
      await expect(remove).toHaveCount(14);
      await remove.first().focus();
      for (let i = 0; i < 14; i++) {
        await expect(remove.nth(i)).toBeFocused();
        expect(await reachable(page), `meal ${i + 1} is covered`).toBe(true);
        await page.keyboard.press('Tab');
      }

      // After removing one, the next one has focus
      const second = await remove.nth(1).getAttribute('aria-label');
      await remove.first().press('Enter');
      await expect(remove).toHaveCount(13);
      await expect(page.getByRole('button', { name: second!, exact: true })).toBeFocused();
      await page.getByRole('button', { name: 'Fortryd' }).press('Enter');
      await expect(page.getByText('Fortrudt')).toBeFocused();
      await expect(remove).toHaveCount(14);

      await toList(page).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Indkøb' })).toBeFocused();
      const copy = page.getByRole('button', { name: 'Kopiér listen' });
      await expect(copy).toBeInViewport({ ratio: 1 });
      await end();
      await expect(copy).toBeInViewport({ ratio: 1 });
      await noSidewaysScroll(page);
      await page.evaluate(() => scrollTo(0, 0));
      await newWeek.click();
      await expect(page.getByRole('button', { name: 'Vælg en ret' })).toBeInViewport({ ratio: 1 });
      await expect(newWeek).toHaveCount(0);
      await expect(remove).toHaveCount(0);
    });
  });
}

/** A phone zoomed to 200 %. */
test.describe('195 × 422', () => {
  test.use({ viewport: { width: 195, height: 422 } });

  test('fits without scrolling sideways', async ({ page }) => {
    await page.goto('/');
    await noSidewaysScroll(page);
    await page.getByRole('button', { name: 'Alle retter', exact: true }).click();
    await page.getByRole('button', { name: /^Karbonader/ }).click();
    await noSidewaysScroll(page);
    await toList(page).click();

    // The name has room beside or above the buttons: a few lines, not one letter on each
    expect((await page.getByRole('link', { name: /^Karbonader/ }).boundingBox())!.width).toBeGreaterThan(100);
    await noSidewaysScroll(page);
  });
});
