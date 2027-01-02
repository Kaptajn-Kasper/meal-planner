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

      await page.getByRole('button', { name: 'Liste', exact: true }).click();
      for (const name of [/^Lasagne/, /^Moussaka/, /^Kokossuppe/, /^Tarteletter/]) {
        await page.getByRole('button', { name }).click();
      }
      await page.evaluate(() => scrollTo(0, 0));
      await expect(page.getByRole('button', { name: /(HelloFresh|Mummum\.dk|Familien)$/ }).first()).toBeInViewport({ ratio: 1 });
      if (!tall) await toList(page).scrollIntoViewIfNeeded();
      await expect(toList(page)).toBeInViewport({ ratio: 1 });
      await noSidewaysScroll(page);

      await toList(page).click();
      const copy = page.getByRole('button', { name: 'Kopiér til Påmindelser' });
      if (!tall) await copy.scrollIntoViewIfNeeded();
      await expect(copy).toBeInViewport({ ratio: 1 });
      await noSidewaysScroll(page);
    });

    test('works with the keyboard without losing focus', async ({ page }) => {
      await page.goto('/');
      const title = (name: string) => page.getByRole('heading', { level: 1, name });
      const offers = page.getByRole('button', { name: /(Kylling|Oksekød|Svinekød|Uden kød)$/ });
      await offers.first().press('Enter');
      await expect(title('Hvem vælger nu?')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(offers.first()).toBeFocused();

      await page.getByRole('button', { name: 'Liste', exact: true }).focus();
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
  });
}
