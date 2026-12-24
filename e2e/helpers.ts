import { expect, Locator, Page } from '@playwright/test';

/** What goes wrong in the page without anybody seeing, such as something that the security headers block */
export const watchProblems = (page: Page): string[] => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    const isRefusal = message.text().startsWith('Failed to load resource');
    if (message.type() === 'error' && !isRefusal) problems.push(message.text());
  });
  return problems;
};

/** What is around it may be moving, so it waits until the place is the same twice */
export const placeOf = async (element: Locator) => {
  let last = '';
  await expect
    .poll(async () => {
      const before = last;
      last = JSON.stringify(await element.boundingBox());
      return last === before && last !== 'null';
    })
    .toBe(true);
  return JSON.parse(last) as { x: number; y: number; width: number; height: number };
};

/** Holds an option of a switch and moves it by a part of the width of one option, without letting go */
export const drag = async (page: Page, option: Locator, parts: number, steps = 8) => {
  const { x, y, width, height } = await placeOf(option);
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + width * parts, y + height / 2, { steps });
};

export const password = 'a good password';

/** The API refuses an account number or an email that somebody already has */
export const newPerson = () => {
  const number = Date.now() * 100 + Math.floor(Math.random() * 100);
  return { email: `person${number}@example.com`, number: String(number) };
};

export const signUp = async (page: Page, person = newPerson()) => {
  await page.goto('/register');
  await page.getByLabel('Nome').fill('Ana Teste');
  await page.getByLabel('E-mail').fill(person.email);
  await page.getByLabel('Idade').fill('30');
  await page.getByLabel('Número da conta').fill(person.number);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Repita a senha').fill(password);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Ana!' })).toBeVisible();
  return person;
};
