export interface Credentials {
  email: string;
  password: string;
}

export interface Login {
  token: string;
  /** In milliseconds */
  expiresIn: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  accountNumber: number;
  createdAt: string;
}

export interface Account extends Credentials {
  name: string;
  age: number;
  accountNumber: number;
}

/** Money that came in when the value is positive, and that went out when it is negative */
export interface Transaction {
  id: number;
  value: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionData = Pick<Transaction, 'value' | 'description'>;
