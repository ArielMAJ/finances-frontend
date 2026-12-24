import { expect, Page, test } from '@playwright/test';

import { placeOf, signUp, watchProblems } from './helpers';

/** The tests have no keyboard, so this makes the visible part smaller as one does. The page keeps its size */
const openKeyboard = (page: Page, area: { height: number; offsetTop: number }) =>
  page.evaluate((change) => {
    const { visualViewport } = window;
    if (!visualViewport) return;
    for (const [name, value] of Object.entries(change))
      Object.defineProperty(visualViewport, name, { value, configurable: true });
    visualViewport.dispatchEvent(new Event('resize'));
  }, area);

for (const area of [
  { name: 'a phone', height: 460, offsetTop: 0 },
  { name: 'a small phone, with the page pushed up', height: 270, offsetTop: 120 },
]) {
  test(`the whole form fits over the keyboard of ${area.name}`, async ({ page }) => {
    const problems = watchProblems(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await signUp(page);
    await page.getByRole('button', { name: 'Nova transação' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Valor')).toBeFocused();
    const before = await placeOf(dialog);

    await openKeyboard(page, area);
    const isInside = async () => {
      const { y, height } = await placeOf(dialog);
      return y >= area.offsetTop && y + height <= area.offsetTop + area.height;
    };
    await expect.poll(isInside).toBe(true);
    // Everything is there without scrolling
    expect(await dialog.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
    await expect(dialog.getByRole('button', { name: 'Salvar' })).toBeInViewport({ ratio: 1 });

    await openKeyboard(page, { height: 667, offsetTop: 0 });
    await expect.poll(async () => (await placeOf(dialog)).height).toBe(before.height);

    await openKeyboard(page, area);
    await dialog.getByLabel('Valor').pressSequentially('1234');
    await dialog.getByLabel('Descrição').fill('Mercado');
    await dialog.getByRole('button', { name: 'Salvar' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Mercado')).toBeVisible();
    expect(problems).toEqual([]);
  });
}
