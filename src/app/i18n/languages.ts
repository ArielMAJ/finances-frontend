import enAccount from './en/account.json';
import enApp from './en/app.json';
import enErrors from './en/errors.json';
import enTransactions from './en/transactions.json';
import esAccount from './es/account.json';
import esApp from './es/app.json';
import esErrors from './es/errors.json';
import esTransactions from './es/transactions.json';
import ptAccount from './pt-BR/account.json';
import ptApp from './pt-BR/app.json';
import ptErrors from './pt-BR/errors.json';
import ptTransactions from './pt-BR/transactions.json';

const english = {
  app: enApp,
  account: enAccount,
  transactions: enTransactions,
  errors: enErrors,
};
type Texts = typeof english;

/** To add a language, copy the files of another one, translate them, and add it here and in `languages` */
export const texts = {
  en: english,
  'pt-BR': { app: ptApp, account: ptAccount, transactions: ptTransactions, errors: ptErrors },
  es: { app: esApp, account: esAccount, transactions: esTransactions, errors: esErrors },
} satisfies Record<string, Texts>;

export type Language = keyof typeof texts;

/** Each one by its own name, for who can't read the current one. The flags are pictures, as Windows has no emojis of them */
export const languages: { code: Language; name: string; flag: string }[] = [
  { code: 'en', name: 'English', flag: 'US' },
  { code: 'pt-BR', name: 'Português', flag: 'BR' },
  { code: 'es', name: 'Español', flag: 'ES' },
];

type Paths<T> = {
  [Key in keyof T & string]: T[Key] extends string ? Key : `${Key}.${Paths<T[Key]>}`;
}[keyof T & string];

/** The keys are checked when compiling, also in the templates */
export type TextKey = Paths<Texts>;

export interface Message {
  key: TextKey;
  params?: Record<string, string | number>;
}
