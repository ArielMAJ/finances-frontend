import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import {
  LucideArrowDownLeft,
  LucideArrowUpRight,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
} from '@lucide/angular';

import { ConfirmDialog } from '../components/confirm-dialog';
import { TransactionDialog } from '../components/transaction-dialog';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { Transaction } from '../core/models';
import { formatMoney, summarize } from '../core/money';
import { ToastService } from '../core/toast';
import { TransactionService } from '../core/transaction.service';

type Filter = 'all' | 'income' | 'expense';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'income', label: 'Entradas' },
  { value: 'expense', label: 'Saídas' },
];

@Component({
  selector: 'app-dashboard-page',
  imports: [
    ConfirmDialog,
    CurrencyPipe,
    DatePipe,
    LucideArrowDownLeft,
    LucideArrowUpRight,
    LucidePencil,
    LucidePlus,
    LucideTrash2,
    TransactionDialog,
  ],
  templateUrl: './dashboard.html',
})
export class DashboardPage {
  private readonly service = inject(TransactionService);
  private readonly toasts = inject(ToastService);
  private readonly dialog = viewChild.required(TransactionDialog);
  private readonly confirmation = viewChild.required(ConfirmDialog);

  protected readonly user = inject(AccountService).user;
  protected readonly transactions = signal<Transaction[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly filter = signal<Filter>('all');
  protected readonly filters = filters;
  protected readonly toDelete = signal<Transaction | null>(null);
  protected readonly deleting = signal(false);

  protected readonly summary = computed(() => summarize(this.transactions() ?? []));
  protected readonly visible = computed(() => {
    const text = this.search().trim().toLowerCase();
    const filter = this.filter();
    return (this.transactions() ?? []).filter(
      ({ value, description }) =>
        (filter === 'all' || (filter === 'income') === value > 0) &&
        (description.toLowerCase().includes(text) || formatMoney(value).includes(text)),
    );
  });
  protected readonly deletionText = computed(() => {
    const transaction = this.toDelete();
    if (!transaction) return '';
    const value = formatMoney(transaction.value);
    return transaction.description ? `${transaction.description}, ${value}.` : `${value}.`;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set(null);
    this.service.list().subscribe({
      next: (transactions) => this.transactions.set(transactions),
      error: (error: unknown) => this.error.set(describeError(error)),
    });
  }

  protected typeSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected add(): void {
    this.dialog().open();
  }

  protected edit(transaction: Transaction): void {
    this.dialog().open(transaction);
  }

  protected askToDelete(transaction: Transaction): void {
    this.toDelete.set(transaction);
    this.confirmation().open();
  }

  protected delete(): void {
    const transaction = this.toDelete();
    if (!transaction) return;
    this.deleting.set(true);
    this.service.delete(transaction.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmation().close();
        this.toasts.success('Transação excluída.');
        this.load();
      },
      error: (error: unknown) => {
        this.deleting.set(false);
        this.toasts.error(describeError(error));
      },
    });
  }
}
