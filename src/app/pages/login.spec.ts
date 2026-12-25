import {
  answer,
  asking,
  button,
  device,
  fill,
  hint,
  notice,
  openApp,
  openLoggedIn,
  page,
  press,
  refuse,
  screen,
  settle,
  text,
  useApp,
} from '../../testing/app';

const open = async () => {
  await openApp('/login', { isLoggedIn: false });
  await answer('GET /health');
};
const LOGIN = 'POST /auth/login';
/** The button of the form, as the option on top of it has the same name */
const send = async () => {
  screen().querySelector<HTMLElement>('form .button-primary')?.click();
  await settle();
};

describe('login', () => {
  useApp();

  it('logs in and shows the statement', async () => {
    await open();
    expect(document.title).toBe('Log in | Finances Manager');
    await fill({ Email: 'ana@example.com', Password: 'secret' });
    await send();
    expect(button('Logging in...').disabled).toBe(true);
    expect(await answer(LOGIN, { expiresIn: 1_800_000 })).toEqual({
      email: 'ana@example.com',
      password: 'secret',
    });
    expect(page()).toBe('/dashboard');
    expect(document.title).toBe('Statement | Finances Manager');
    await answer('GET /user/me', { name: 'Ana' });
    await answer('GET /user/me/transactions', []);
  });

  it('says what is missing before sending', async () => {
    await open();
    await fill({ Email: 'ana', Password: '' });
    expect(hint('Email')).toBe('Type a complete email, like name@example.com.');
    expect(hint('Password')).toBe('Fill in this field.');
    await send();
    expect(asking(LOGIN)).toBe(0);
  });

  const problems: [number, string | undefined, string][] = [
    [401, 'Invalid authentication input.', 'Wrong email or password.'],
    [
      429,
      'Too many failed login attempts. Try again later.',
      'Too many tries. Wait 15 minutes and try again.',
    ],
    [0, undefined, 'We could not connect. Try again in a few minutes.'],
    [500, 'java.lang.Exception', 'Something went wrong. Try again.'],
  ];
  for (const [status, detail, message] of problems) {
    it(`explains the answer ${status}, and lets try again`, async () => {
      await open();
      await fill({ Email: 'ana@example.com', Password: 'secret' });
      await send();
      await refuse(LOGIN, status, detail);
      expect(screen().querySelector('form [role=alert]')?.textContent.trim()).toBe(message);
      expect(page()).toBe('/login');
      await send();
      expect(asking(LOGIN)).toBe(1);
    });
  }
});

describe('who can open each page', () => {
  useApp();

  for (const path of ['/', '/dashboard', '/settings', '/nothing']) {
    it(`sends from ${path} to the login who has none`, async () => {
      await openApp(path, { isLoggedIn: false });
      expect(page()).toBe('/login');
      await answer('GET /health');
    });
  }

  it('sends to the statement who already logged in', async () => {
    await openApp('/login');
    expect(page()).toBe('/dashboard');
    await answer('GET /user/me', { name: 'Ana' });
    await answer('GET /user/me/transactions', []);
  });

  it('logs out, even if the API does not answer', async () => {
    await openLoggedIn('/dashboard');
    await press('Log out');
    expect(page()).toBe('/login');
    expect(localStorage.getItem('sessionExpiresAt')).toBeNull();
    await refuse('POST /auth/logout', 0);
    expect(notice()).toContain('We could not finish logging out.');
    await press('Close notice');
    expect(notice()).toBe('');
    await answer('GET /health');
  });
});

describe('while the server wakes up', () => {
  useApp();
  afterEach(() => vi.useRealTimers());

  it('only says it when it takes long, and until it answers', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    await openApp('/login', { isLoggedIn: false });
    expect(text()).not.toContain('We are getting everything ready.');
    await vi.advanceTimersByTimeAsync(2500);
    await settle();
    expect(text()).toContain('We are getting everything ready.');
    await refuse('GET /health', 0);
    expect(text()).not.toContain('We are getting everything ready.');
  });
});

describe('language and appearance', () => {
  useApp();

  it('starts in the language of the device, and changes everything at once', async () => {
    device.languages = ['pt-BR'];
    await open();
    expect(document.documentElement.lang).toBe('pt-BR');
    expect(document.title).toBe('Entrar | Finances Manager');
    await press('Idioma e aparência: Português');
    await press('Español');
    expect(document.documentElement.lang).toBe('es');
    expect(localStorage.getItem('language')).toBe('es');
    expect(button('Idioma y apariencia: Español').getAttribute('aria-expanded')).toBe('false');
  });

  it('follows the device until somebody chooses', async () => {
    device.isDark = true;
    await open();
    const mode = () => document.documentElement.dataset['mode'];
    const darkMode = () => button('Dark mode').getAttribute('aria-checked');
    expect([mode(), darkMode()]).toEqual(['dark', 'true']);

    device.listeners.forEach((listener) => listener({ matches: false }));
    await settle();
    expect([mode(), darkMode()]).toEqual(['light', 'false']);

    await press('Dark mode');
    expect([mode(), localStorage.getItem('theme')]).toEqual(['dark', 'dark']);
    device.listeners.forEach((listener) => listener({ matches: false }));
    await settle();
    expect(mode()).toBe('dark');

    await press('Language and appearance: English');
    await press('Light');
    expect(mode()).toBe('light');
  });

  it('closes with Esc or a press outside', async () => {
    await open();
    const isOpen = () =>
      button('Language and appearance: English').getAttribute('aria-expanded') === 'true';
    for (const close of [
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      new Event('pointerdown', { bubbles: true }),
    ]) {
      await press('Language and appearance: English');
      expect(isOpen()).toBe(true);
      const target = close instanceof KeyboardEvent ? button('Español') : document.body;
      target.dispatchEvent(close);
      await settle();
      expect(isOpen()).toBe(false);
    }
  });

  it('works where nothing can be saved', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    await open();
    await press('Dark mode');
    expect(document.documentElement.dataset['mode']).toBe('dark');
  });
});
