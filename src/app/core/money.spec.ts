import { Transaction } from './models';
import { parseMoney, summarize } from './money';

const transactions = (...values: number[]) => values.map((value) => ({ value }) as Transaction);

describe('money', () => {
  it('reads the digits from the right', () => {
    expect(parseMoney('R$ 12,34')).toBe(12.34);
    expect(parseMoney('R$ 1.234,567')).toBe(12345.67);
    expect(parseMoney('')).toBe(0);
  });

  it('adds without losing cents', () => {
    expect(summarize(transactions(0.1, 0.2, -0.3, -5))).toEqual({
      income: 0.3,
      expenses: 5.3,
      balance: -5,
    });
    expect(summarize([])).toEqual({ income: 0, expenses: 0, balance: 0 });
  });
});
