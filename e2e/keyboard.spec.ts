import { expect, Page, test } from '@playwright/test';

import { placeOf, signUp, watchProblems } from './helpers';

/** The tests have no keyboard, so this makes the visible part smaller as one does. The page keeps its size */
const openKeyboard = (page: Page, area: { height: number; offsetTop: number }, tells = true) =>
  page.evaluate(
    ([change, tells]) => {
      const { visualViewport } = window;
      if (!visualViewport) return;
      for (const [name, value] of Object.entries(change))
        Object.defineProperty(visualViewport, name, { value, configurable: true });
      if (tells) visualViewport.dispatchEvent(new Event('resize'));
    },
    [area, tells] as const,
  );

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
    // One below the other
    const value = await placeOf(dialog.getByLabel('Valor'));
    const description = await placeOf(dialog.getByLabel('Descrição'));
    expect(description.x).toBe(value.x);
    expect(description.y).toBeGreaterThanOrEqual(value.y + value.height);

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

test('the form opens in its place, even if the phone does not tell that the keyboard opened', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signUp(page);
  await page.getByRole('button', { name: 'Nova transação' }).first().click();
  await openKeyboard(page, { height: 460, offsetTop: 0 }, false);
  const dialog = page.getByRole('dialog');
  await expect
    .poll(async () => {
      const { y, height } = await placeOf(dialog);
      return y < 30 && y + height <= 460;
    })
    .toBe(true);
});
