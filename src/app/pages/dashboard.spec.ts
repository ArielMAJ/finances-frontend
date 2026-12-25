import {
  ana,
  answer,
  asking,
  button,
  field,
  hint,
  notice,
  openApp,
  openDialog,
  openLoggedIn,
  page,
  press,
  refuse,
  screen,
  text,
  transaction,
  type,
  useApp,
} from '../../testing/app';

const LIST = 'GET /user/me/transactions';
const some = [
  transaction(1, 1000, 'Salary'),
  transaction(2, -12.34, 'Groceries'),
  transaction(3, -5),
];
const listed = () =>
  [...screen().querySelectorAll('app-dashboard-page li')].map((it) =>
    it.textContent.replace(/\s+/g, ' ').trim(),
  );

describe('statement', () => {
  useApp();

  it('shows who it is of, what there is, and the sums', async () => {
    await openLoggedIn('/dashboard', some);
    expect(text()).toContain('Hello, Ana!');
    expect(text()).toContain('Account 123');
    expect(text()).toContain('Balance R$ 982.66');
    expect(text()).toContain('Income R$ 1,000.00');
    expect(text()).toContain('Expenses R$ 17.34');
    expect(listed()).toHaveLength(3);
    expect(listed()[1]).toContain('-R$ 12.34');
    expect(listed()[2]).toContain('No description');
  });

  it('says that it is loading, and offers to try again when it fails', async () => {
    await openApp('/dashboard');
    expect(screen().querySelector('[role=status]')?.ariaLabel).toBe('Loading the transactions');
    await answer('GET /user/me', ana);
    await refuse(LIST, 0);
    expect(text()).toContain('We could not connect.');
    await press('Try again');
    await answer(LIST, some);
    expect(listed()).toHaveLength(3);
    expect(text()).not.toContain('We could not connect.');
  });

  it('helps who has nothing yet', async () => {
    await openLoggedIn('/dashboard');
    expect(text()).toContain('Your transactions show up here.');
    await press('Add the first one');
    expect(openDialog()).toBe('New transaction');
  });

  it('finds by kind, by words and by amount', async () => {
    await openLoggedIn('/dashboard', some);
    await press('Income');
    expect(listed()).toEqual([expect.stringContaining('Salary')]);
    await press('Expenses');
    expect(listed()).toHaveLength(2);
    await type('Search transactions', ' GROCER ');
    expect(listed()).toEqual([expect.stringContaining('Groceries')]);
    await type('Search transactions', '12.34');
    expect(listed()).toEqual([expect.stringContaining('Groceries')]);
    // The sums are of everything, and not only of what was found
    expect(text()).toContain('Balance R$ 982.66');
    await press('Income');
    expect(listed()).toEqual(['No transactions found.']);
  });
});

describe('adding and changing a transaction', () => {
  useApp();
  const TRANSACTIONS = '/user/me/transactions';

  it('adds an expense, with the digits entering from the right', async () => {
    await openLoggedIn('/dashboard');
    await press('New transaction');
    await type('Amount', '1');
    expect(field('Amount').value).toBe('R$\u00a00.01');
    await type('Amount', 'R$ 0.01234');
    expect(field('Amount').value).toBe('R$\u00a012.34');
    await type('Description', '  Groceries ');
    await press('Save');
    expect(button('Saving...').disabled).toBe(true);
    expect(await answer(`POST ${TRANSACTIONS}`, some[1])).toEqual({
      value: -12.34,
      description: 'Groceries',
    });
    expect(openDialog()).toBeUndefined();
    expect(notice()).toBe('Transaction added.');
    await answer(LIST, [some[1]]);
    expect(listed()).toHaveLength(1);
  });

  it('adds an income', async () => {
    await openLoggedIn('/dashboard');
    await press('New transaction');
    screen().querySelectorAll<HTMLElement>('dialog[open] [role=radio]')[1].click();
    await type('Amount', '500');
    await press('Save');
    expect(await answer(`POST ${TRANSACTIONS}`)).toEqual({ value: 5, description: '' });
    await answer(LIST, []);
  });

  it('asks for an amount before sending', async () => {
    await openLoggedIn('/dashboard');
    await press('New transaction');
    await press('Save');
    expect(hint('Amount')).toBe('Fill in this field.');
    await type('Amount', '000');
    await press('Save');
    expect(hint('Amount')).toBe('Fill in this field.');
    expect(asking(`POST ${TRANSACTIONS}`)).toBe(0);
  });

  it('changes one, starting from what it was', async () => {
    await openLoggedIn('/dashboard', some);
    await press('Edit Salary');
    expect(openDialog()).toBe('Edit transaction');
    expect(field('Amount').value).toBe('R$\u00a01,000.00');
    expect(field('Description').value).toBe('Salary');
    await type('Description', 'Bonus');
    await press('Save');
    expect(await answer(`PUT ${TRANSACTIONS}/1`)).toEqual({ value: 1000, description: 'Bonus' });
    expect(notice()).toBe('Transaction updated.');
    await answer(LIST, some);

    // The next one starts empty
    await press('New transaction');
    expect(field('Amount').value).toBe('');
    expect(field('Description').value).toBe('');
  });

  it('keeps what was typed when it could not be saved', async () => {
    await openLoggedIn('/dashboard');
    await press('New transaction');
    await type('Amount', '700');
    await press('Save');
    await refuse(`POST ${TRANSACTIONS}`, 409, 'You reached the limit of 5 transactions.');
    expect(notice()).toBe('You reached the limit of transactions of your account.');
    expect(openDialog()).toBe('New transaction');
    expect(field('Amount').value).toBe('R$\u00a07.00');
    expect(button('Save').disabled).toBe(false);
  });
});

describe('deleting a transaction', () => {
  useApp();

  it('asks first, and says which one', async () => {
    await openLoggedIn('/dashboard', some);
    await press('Delete Groceries');
    expect(openDialog()).toBe('Delete transaction?');
    expect(text()).toContain('Groceries, -R$ 12.34.');
    await press('Cancel');
    expect(openDialog()).toBeUndefined();

    await press('Delete transaction');
    expect(text()).toContain('-R$ 5.00.');
    await press('Delete');
    await answer('DELETE /user/me/transactions/3');
    expect(notice()).toBe('Transaction deleted.');
    expect(openDialog()).toBeUndefined();
    await answer(LIST, some.slice(0, 2));
    expect(listed()).toHaveLength(2);
  });

  it('says when it was already gone', async () => {
    await openLoggedIn('/dashboard', some);
    await press('Delete Salary');
    await press('Delete');
    await refuse('DELETE /user/me/transactions/1', 404, 'Financial Transaction not found.');
    expect(notice()).toBe('This transaction no longer exists.');
    expect(button('Delete').disabled).toBe(false);
  });
});

describe('the login of who is using it', () => {
  useApp();

  it('goes back to the login page when the login ends', async () => {
    await openApp('/dashboard');
    await refuse('GET /user/me', 401, 'You logged in somewhere else.');
    await refuse(LIST, 401, 'You logged in somewhere else.');
    expect(page()).toBe('/login');
    expect(notice()).toBe('You logged in somewhere else, so this login ended.');
    await answer('GET /health');
  });

  it('says that the name could not be loaded, and still shows the rest', async () => {
    await openApp('/dashboard');
    await refuse('GET /user/me', 500);
    await answer(LIST, some);
    expect(notice()).toBe('Something went wrong. Try again.');
    expect(text()).toContain('Hello!');
    expect(listed()).toHaveLength(3);
  });
});
