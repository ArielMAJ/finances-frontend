import { expect, Page, test } from '@playwright/test';

import { watchProblems } from './helpers';

const password = 'a good password';
let count = 0;
const newPerson = () => {
  const number = Date.now() * 10 + (count++ % 10);
  return { email: `person${number}@example.com`, number: String(number) };
};

const signUp = async (page: Page, person = newPerson()) => {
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

const logIn = async (page: Page, email: string, typed = password) => {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(typed);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
};

const add = async (page: Page, kind: 'Entrada' | 'Saída', digits: string, description: string) => {
  await page.getByRole('button', { name: 'Nova transação' }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog');
  // It always opens in this side
  await expect(dialog.getByRole('radio', { name: 'Saída' })).toBeChecked();
  if (kind === 'Entrada') await dialog.getByRole('radio', { name: kind }).click();
  await dialog.getByLabel('Valor').pressSequentially(digits);
  await dialog.getByLabel('Descrição').fill(description);
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('listitem').filter({ hasText: description })).toBeVisible();
};

test('keeps the transactions of a new account', async ({ page }) => {
  const problems = watchProblems(page);
  await signUp(page);
  await expect(page.getByText('Suas transações aparecem aqui.')).toBeVisible();

  await add(page, 'Entrada', '850000', 'Salário');
  await add(page, 'Saída', '45678', 'Mercado');
  const balance = page.locator('dd').first();
  await expect(balance).toHaveText('R$ 8.043,22');

  await page.getByRole('button', { name: 'Editar Mercado' }).click();
  await expect(page.getByLabel('Valor')).toHaveValue(/^R\$\s456,78$/);
  await page.getByLabel('Valor').fill('50000');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(balance).toHaveText('R$ 8.000,00');

  await page.getByRole('radio', { name: 'Saídas' }).click();
  await expect(page.getByText('Salário')).toBeHidden();
  await page.getByRole('button', { name: 'Excluir Mercado' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Nenhuma transação encontrada.')).toBeVisible();
  await expect(balance).toHaveText('R$ 8.500,00');
  expect(problems).toEqual([]);
});

test('no script can read the login, which ends on logout', async ({ page, context }) => {
  const { email } = await signUp(page);
  const [cookie] = await context.cookies('http://localhost:8080');
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Strict' });
  const stored = await page.evaluate(() => JSON.stringify(localStorage) + document.cookie);
  expect(stored).not.toContain(cookie.value);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Ana!' })).toBeVisible();
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL('/login');
  await expect.poll(() => context.cookies('http://localhost:8080')).toEqual([]);
  await page.goto('/dashboard');
  await expect(page).toHaveURL('/login');

  await logIn(page, email, 'not this one');
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos.');
  await logIn(page, email);
  await expect(page).toHaveURL('/dashboard');
});

test('says when the login no longer works', async ({ page, context }) => {
  await signUp(page);
  await context.clearCookies();
  await page.reload();
  await expect(page).toHaveURL('/login');
  await expect(page.getByText('Sua sessão expirou. Entre novamente.')).toBeVisible();
});

test('changes and deletes the account', async ({ page }) => {
  const { email } = await signUp(page);
  const other = newPerson();
  await page.getByRole('radio', { name: 'Conta' }).click();
  await expect(page.getByLabel('E-mail')).toHaveValue(email);
  await page.getByLabel('E-mail').fill(other.email);
  const form = page.locator('app-account-form');
  await form.getByLabel('Senha atual').fill('not this one');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('A senha atual está incorreta.')).toBeVisible();
  const newPassword = 'another good password';
  await page.getByLabel('Nova senha', { exact: true }).fill(newPassword);
  await page.getByLabel('Repita a nova senha').fill(newPassword);
  await form.getByLabel('Senha atual').fill(password);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Dados atualizados.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('E-mail')).toHaveValue(other.email);

  await page.getByRole('button', { name: 'Excluir a conta' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Excluir' }).click();
  await expect(dialog.getByText('Preencha este campo.')).toBeVisible();
  await dialog.getByLabel('Senha atual').fill(password);
  await dialog.getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('A senha atual está incorreta.')).toBeVisible();
  await dialog.getByLabel('Senha atual').fill(newPassword);
  await dialog.getByRole('button', { name: 'Excluir' }).click();
  await expect(page).toHaveURL('/login');
  await logIn(page, other.email, newPassword);
  await expect(page.getByRole('alert')).toBeVisible();
});

test('says what is wrong before sending', async ({ page }) => {
  const { email } = await signUp(page);
  await page.getByRole('button', { name: 'Sair' }).click();
  await page.goto('/register');
  await page.getByLabel('Nome').fill('Ana');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Idade').fill('15');
  await page.getByLabel('Número da conta').fill(newPerson().number);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Repita a senha').fill('another one');
  const create = page.getByRole('button', { name: 'Criar conta' });
  await create.click();
  await expect(page.getByText('O mínimo é 18.')).toBeVisible();
  await expect(page.getByText('As senhas não são iguais.')).toBeVisible();

  await page.getByLabel('Idade').fill('18');
  await page.getByLabel('Repita a senha').fill(password);
  await create.click();
  await expect(page.getByText('Este e-mail já está em uso.')).toBeVisible();
});
