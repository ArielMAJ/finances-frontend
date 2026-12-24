import { expect, Page, test } from '@playwright/test';

import { placeOf, watchProblems } from './helpers';

/** The tests have no keyboard, so this makes the visible part smaller as one does. The page keeps its size */
const openKeyboard = (page: Page, area: { height: number; offsetTop: number }) =>
  page.evaluate((change) => {
    const { visualViewport } = window;
    if (!visualViewport) return;
    for (const [name, value] of Object.entries(change))
      Object.defineProperty(visualViewport, name, { value, configurable: true });
    visualViewport.dispatchEvent(new Event('resize'));
  }, area);

test.beforeEach(async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Nome').fill('Ana Teste');
  await page.getByLabel('E-mail').fill(`keyboard${Date.now()}${Math.random()}@example.com`);
  await page.getByLabel('Idade').fill('30');
  await page.getByLabel('Número da conta').fill('12345');
  await page.getByLabel('Senha', { exact: true }).fill('a good password');
  await page.getByLabel('Repita a senha').fill('a good password');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL('/dashboard');
});

for (const area of [
  { name: 'a phone', height: 460, offsetTop: 0 },
  { name: 'a small phone, with the page pushed up', height: 270, offsetTop: 120 },
]) {
  test(`the whole form fits over the keyboard of ${area.name}`, async ({ page }) => {
    const problems = watchProblems(page);
    await page.setViewportSize({ width: 375, height: 667 });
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
