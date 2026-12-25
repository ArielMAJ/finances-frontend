import { expect, test } from '@playwright/test';

import { drag, placeOf, signUp, watchProblems } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('E-mail')).toBeVisible();
});

test.describe('login and new account', () => {
  test('a press on any side changes to the other', async ({ page }) => {
    const logIn = page.getByRole('radio', { name: 'Entrar' });
    await logIn.click();
    await expect(page).toHaveURL('/register');
    await expect(page.getByLabel('Nome')).toBeVisible();
    await page.getByRole('radio', { name: 'Criar conta' }).click();
    await expect(page).toHaveURL('/login');
  });

  test('changes while it is dragged, before letting go', async ({ page }) => {
    await drag(page, page.getByRole('radio', { name: 'Entrar' }), 0.8);
    await expect(page).toHaveURL('/register');
    await page.mouse.up();
    await expect(page.getByRole('radio', { name: 'Criar conta' })).toBeChecked();
    // Letting go is not one more press
    await page.waitForTimeout(300);
    await expect(page).toHaveURL('/register');
  });

  test('goes back when the drag is short', async ({ page }) => {
    const logIn = page.getByRole('radio', { name: 'Entrar' });
    await drag(page, logIn, 0.45);
    await page.waitForTimeout(250);
    await page.mouse.up();
    await expect(page).toHaveURL('/login');
    const thumb = page.locator('main .slide-thumb');
    expect((await placeOf(thumb)).x).toBeCloseTo((await placeOf(logIn)).x, 0);
  });

  test('works with the arrows', async ({ page }) => {
    await page.getByRole('radio', { name: 'Entrar' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL('/register');
    await expect(page.getByRole('radio', { name: 'Criar conta' })).toBeFocused();
  });
});

test.describe('light and dark', () => {
  const mode = '(document.documentElement.dataset.mode)';

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`language and mode look the same before and after logging in, in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const look = async () => {
        await page.mouse.move(0, 500);
        const preferences = page.locator('app-preferences');
        const { y, width, height } = await placeOf(preferences);
        const styles = await preferences.evaluate((element) => {
          const header = element.closest('header');
          return [header, element, ...element.querySelectorAll('button, button *')].map((one) => {
            const style = one && getComputedStyle(one);
            return style && [style.color, style.backgroundColor, style.border, style.boxShadow];
          });
        });
        return { y, width, height, styles };
      };
      const before = await look();
      await signUp(page);
      await expect.poll(look).toEqual(before);
    });
  }

  test('the switch stands out from what is behind it, and all the colors end together', async ({
    page,
  }) => {
    await page.getByRole('switch').click();
    const colors = () =>
      page.getByRole('switch').evaluate((element) => {
        const bar = element.closest('header');
        return [element, bar].map((one) => one && getComputedStyle(one).backgroundColor);
      });
    await expect.poll(async () => (await colors())[0]).toBe('rgb(28, 28, 28)');
    await expect(page.locator('html')).not.toHaveClass(/changing/);
    expect((await colors())[1]).not.toBe('rgb(28, 28, 28)');
    // Only the page itself fades them, or what is inside of something would end later
    const fading = await page.evaluate(async () => {
      document.querySelector<HTMLElement>('[role=switch]')?.click();
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return document
        .getAnimations()
        .flatMap((one) => (one instanceof CSSTransition ? one.transitionProperty : []));
    });
    expect(fading).toContain('--track');
    expect(fading.filter((property) => /color|stroke/.test(property))).toEqual([]);
  });

  test('the switch changes it, and the choice stays', async ({ page }) => {
    const theme = page.getByRole('switch');
    await expect(theme).not.toBeChecked();
    await theme.click();
    await expect(theme).toBeChecked();
    expect(await page.evaluate(mode)).toBe('dark');

    // Before the app itself runs
    await page.route('**/main-*.js', (route) => route.abort());
    await page.reload();
    expect(await page.evaluate(mode)).toBe('dark');
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(background).toBe('rgb(28, 28, 28)');
  });

  test('another website can choose them for one visit', async ({ page, context }) => {
    await page.goto('/login?theme=dark&language=es');
    await expect(page.getByLabel('Correo')).toBeVisible();
    expect(await page.evaluate(mode)).toBe('dark');
    await expect(page).toHaveURL('/login');
    await page.reload();
    await expect(page.getByLabel('Correo')).toBeVisible();
    expect(await page.evaluate(mode)).toBe('dark');

    await page.getByRole('switch').click();
    await page.reload();
    expect(await page.evaluate(mode)).toBe('light');

    const other = await context.newPage();
    await other.goto('/login');
    await expect(other.getByLabel('E-mail')).toBeVisible();
  });

  test('can be dragged', async ({ page }) => {
    const theme = page.getByRole('switch');
    await drag(page, theme.locator('span.relative').first(), 1);
    await expect(theme).toBeChecked();
    await page.mouse.up();
    await page.waitForTimeout(300);
    await expect(theme).toBeChecked();
  });

  test('follows the device until somebody chooses', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.getByRole('switch')).toBeChecked();
    await page.getByRole('switch').click();
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.getByRole('switch')).not.toBeChecked();
  });

  test('goes through three options in one drag', async ({ page }) => {
    await page.getByRole('button', { name: /Idioma e aparência/ }).click();
    const group = page.getByRole('radiogroup', { name: 'Aparência' });
    const automatic = group.getByRole('radio', { name: 'Automático' });
    const thumb = await placeOf(group.locator('.slide-thumb'));
    expect(thumb.width).toBeCloseTo((await placeOf(automatic)).width, 0);
    await drag(page, automatic, 2, 20);
    await expect(group.getByRole('radio', { name: 'Escuro' })).toBeChecked();
    await page.mouse.up();
    expect(await page.evaluate(mode)).toBe('dark');
  });
});

test.describe('language', () => {
  test('is the one of the device, and then the chosen one', async ({ page }) => {
    const problems = watchProblems(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await page.getByRole('button', { name: /Idioma e aparência/ }).click();
    await page.getByRole('button', { name: 'Español', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByLabel('Contraseña')).toBeVisible();
    await expect(page).toHaveTitle('Entrar | Finances Manager');

    await page.reload();
    await expect(page.getByText('Sigue tus ingresos, gastos y saldo.')).toBeVisible();
    expect(problems).toEqual([]);
  });

  test('an error that is showing also changes', async ({ page }) => {
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page.getByText('Preencha este campo.')).toHaveCount(2);
    await page.getByRole('button', { name: /Idioma e aparência/ }).click();
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await expect(page.getByText('Fill in this field.')).toHaveCount(2);
  });
});

test('nothing goes out of the screen in any language', async ({ page }) => {
  for (const name of ['English', 'Español', 'Português']) {
    await page.locator('app-preferences > button').click();
    await page.getByRole('button', { name, exact: true }).click();
    await page.waitForTimeout(400);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  }
});
