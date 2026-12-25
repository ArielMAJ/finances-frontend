import {
  ana,
  answer,
  asking,
  button,
  field,
  fill,
  hint,
  notice,
  openApp,
  openDialog,
  openLoggedIn,
  page,
  press,
  refuse,
  screen,
  settle,
  type,
  useApp,
} from '../../testing/app';

const SIGN_UP = 'POST /user/signup';
const LOGIN = 'POST /auth/login';
const ME = '/user/me';
const right = {
  Name: ' Bia Lima ',
  Email: 'bia@example.com',
  Age: '25',
  'Account number': '456',
  Password: 'long-enough',
  'Repeat the password': 'long-enough',
};
/** The button of the form, as the option on top of it can have the same name */
const send = async () => {
  screen().querySelector<HTMLElement>('app-account-form button')?.click();
  await settle();
};

describe('new account', () => {
  useApp();
  const open = async () => {
    await openApp('/register', { isLoggedIn: false });
    await answer('GET /health');
  };

  it('creates it, logs in and welcomes', async () => {
    await open();
    await fill(right);
    await send();
    const sent = await answer(SIGN_UP, { ...ana, email: 'bia@example.com' });
    expect(sent).toMatchObject({ name: 'Bia Lima', age: 25, accountNumber: 456 });
    expect(await answer(LOGIN, { expiresIn: 1_800_000 })).toEqual({
      email: 'bia@example.com',
      password: 'long-enough',
    });
    expect(page()).toBe('/dashboard');
    expect(notice()).toBe('Account created. Welcome!');
    await answer('GET /user/me', ana);
    await answer('GET /user/me/transactions', []);
  });

  it('goes to the login when the account was created but could not log in', async () => {
    await open();
    await fill(right);
    await send();
    await answer(SIGN_UP, ana);
    await refuse(LOGIN, 0);
    // Creating it again would say that the email is already in use
    expect(page()).toBe('/login');
    expect(notice()).toBe('Account created. Log in to continue.');
  });

  it('says what is wrong in each field, and sends nothing', async () => {
    await open();
    await send();
    for (const label of Object.keys(right)) expect(hint(label)).toBe('Fill in this field.');
    const wrong: [string, string, string][] = [
      ['Name', 'A', 'Use at least 2 characters.'],
      ['Name', 'a'.repeat(101), 'Use up to 100 characters.'],
      ['Email', 'bia', 'Type a complete email, like name@example.com.'],
      ['Age', '17', 'The minimum is 18.'],
      ['Age', '121', 'The maximum is 120.'],
      ['Account number', '12a', 'Use only numbers.'],
      ['Password', 'short', 'Use at least 8 characters.'],
      ['Password', 'a'.repeat(73), 'Use up to 72 characters.'],
    ];
    for (const [label, value, message] of wrong) {
      await fill({ ...right, [label]: value });
      expect(hint(label)).toBe(message);
      await send();
    }
    await fill({ ...right, 'Repeat the password': 'other' });
    expect(hint('Repeat the password')).toBe('The passwords are different.');
    // Also when the first one changes after it
    await fill(right);
    await type('Password', 'another-one');
    expect(hint('Repeat the password')).toBe('The passwords are different.');
    await send();
    expect(asking(SIGN_UP)).toBe(0);
  });

  it('keeps what was typed when the API refuses it', async () => {
    await open();
    await fill(right);
    await send();
    await refuse(SIGN_UP, 409, 'Email already in use.');
    expect(notice()).toBe('This email is already in use.');
    expect(field('Email').value).toBe('bia@example.com');
    await send();
    expect(asking(SIGN_UP)).toBe(1);
  });

  it('shows the passwords only when asked', async () => {
    await open();
    expect(field('Password').type).toBe('password');
    field('Show the password').click();
    await settle();
    expect([field('Password').type, field('Repeat the password').type]).toEqual(['text', 'text']);
  });

  it('goes to the login and back', async () => {
    await open();
    await press('Log in');
    expect(page()).toBe('/login');
    await press('Create account');
    expect(page()).toBe('/register');
  });
});

describe('my account', () => {
  useApp();

  it('changes it without changing the password', async () => {
    await openLoggedIn('/settings');
    expect(field('Name').value).toBe('Ana Souza');
    await send();
    expect(hint('Current password')).toBe('Fill in this field.');
    expect(asking(`PUT ${ME}`)).toBe(0);

    await fill({ Name: 'Ana Lima', 'Current password': 'secret' });
    await send();
    expect(await answer(`PUT ${ME}`, { ...ana, name: 'Ana Lima' })).toMatchObject({
      name: 'Ana Lima',
      currentPassword: 'secret',
      newPassword: null,
    });
    await answer(`GET ${ME}`, { ...ana, name: 'Ana Lima' });
    expect(notice()).toBe('Account updated.');
    expect(field('Name').value).toBe('Ana Lima');
    expect(field('Current password').value).toBe('');
  });

  it('changes the password, when it is repeated', async () => {
    await openLoggedIn('/settings');
    await fill({ 'New password': 'brand-new-1', 'Current password': 'secret' });
    await send();
    expect(asking(`PUT ${ME}`)).toBe(0);
    await type('Repeat the new password', 'brand-new-1');
    await send();
    const sent = await refuse(`PUT ${ME}`, 400, 'The current password is wrong.');
    expect(sent).toMatchObject({ newPassword: 'brand-new-1' });
    expect(notice()).toBe('The current password is wrong.');
    expect(button('Save').disabled).toBe(false);
  });

  it('deletes it only with the password, and then logs out', async () => {
    await openLoggedIn('/settings');
    await press('Delete account');
    expect(openDialog()).toBe('Delete the account?');
    await press('Delete');
    expect(asking(`DELETE ${ME}`)).toBe(0);

    const password = () =>
      screen().querySelector<HTMLInputElement>('#deletePassword') as HTMLInputElement;
    const typePassword = async (value: string) => {
      password().value = value;
      password().dispatchEvent(new Event('input'));
      await press('Delete');
    };
    await typePassword('wrong');
    await refuse(`DELETE ${ME}`, 400, 'The current password is wrong.');
    expect(notice()).toBe('The current password is wrong.');
    expect(page()).toBe('/settings');

    // What was typed doesn't stay there
    await press('Cancel');
    await press('Delete account');
    expect(password().value).toBe('');
    await typePassword('secret');
    expect(await answer(`DELETE ${ME}`)).toEqual({ currentPassword: 'secret' });
    await answer('POST /auth/logout');
    expect(page()).toBe('/login');
    expect(notice()).toBe('Account deleted.');
    await answer('GET /health');
  });

  it('goes to the statement and back', async () => {
    await openLoggedIn('/settings');
    await press('Statement');
    expect(page()).toBe('/dashboard');
    await answer('GET /user/me/transactions', []);
    await press('Account');
    expect(page()).toBe('/settings');
  });
});
