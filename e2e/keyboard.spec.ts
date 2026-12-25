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

test('nothing in the form moves when a keyboard opens, changes or closes', async ({ page }) => {
  const problems = watchProblems(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await signUp(page);
  await page.getByRole('button', { name: 'Nova transação' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Valor')).toBeFocused();
  const places = () =>
    Promise.all(
      [
        dialog,
        dialog.getByLabel('Valor'),
        dialog.getByLabel('Descrição'),
        dialog.getByRole('button', { name: 'Salvar' }),
      ].map(placeOf),
    );
  const before = await places();

  // The one of numbers, the one of text, the one of text with suggestions, and none
  for (const height of [420, 375, 340, 667]) {
    await openKeyboard(page, { height, offsetTop: 0 });
    await dialog.getByLabel(height === 420 ? 'Valor' : 'Descrição').focus();
    expect(await places()).toEqual(before);
    expect(before[0].y + before[0].height).toBeLessThanOrEqual(height);
  }

  // What is wrong doesn't push the rest either
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog.getByText('Preencha este campo')).toBeVisible();
  expect(await places()).toEqual(before);
  expect(problems).toEqual([]);
});

test('the form can be used over a keyboard that leaves very little space', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await signUp(page);
  await page.getByRole('button', { name: 'Nova transação' }).first().click();
  const dialog = page.getByRole('dialog');
  const area = { height: 270, offsetTop: 120 };
  await openKeyboard(page, area);
  await expect
    .poll(async () => {
      const { y, height } = await placeOf(dialog);
      return y >= area.offsetTop && y + height <= area.offsetTop + area.height;
    })
    .toBe(true);
  await dialog.getByLabel('Valor').pressSequentially('1234');
  await dialog.getByLabel('Descrição').fill('Mercado');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Mercado')).toBeVisible();
});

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
