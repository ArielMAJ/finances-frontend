export interface Credentials {
  email: string;
  password: string;
}

export interface Login {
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

/** The API asks for the current password again, and only changes it when there is a new one */
export interface AccountUpdate extends Omit<Account, 'password'> {
  currentPassword: string;
  newPassword: string | null;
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
