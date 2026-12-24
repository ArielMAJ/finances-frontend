import { Transaction } from './models';

const format = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
/** 999 billion, so the cents stay exact */
const MAX_DIGITS = 14;

export const formatMoney = (value: number): string => format.format(value);

/** The digits enter from the right, as in a payment machine: "1234" is R$ 12,34 */
export const parseMoney = (text: string): number =>
  Number(text.replace(/\D/g, '').slice(-MAX_DIGITS)) / 100;

export interface Summary {
  income: number;
  expenses: number;
  balance: number;
}

/** Adds in cents, as 0.1 + 0.2 is not 0.3 */
export const summarize = (transactions: Transaction[]): Summary => {
  let income = 0;
  let expenses = 0;
  for (const { value } of transactions) {
    const cents = Math.round(value * 100);
    if (cents > 0) income += cents;
    else expenses -= cents;
  }
  return { income: income / 100, expenses: expenses / 100, balance: (income - expenses) / 100 };
};
