import { Component, computed, inject, signal, viewChild } from '@angular/core';
import {
  LucideArrowDownLeft,
  LucideArrowUpRight,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
} from '@lucide/angular';

import { ConfirmDialog } from '../components/confirm-dialog';
import { Option, Options } from '../components/options';
import { TransactionDialog } from '../components/transaction-dialog';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { Transaction } from '../core/models';
import { summarize } from '../core/money';
import { SmoothHeight } from '../core/smooth-height';
import { ToastService } from '../core/toast';
import { TransactionService } from '../core/transaction.service';
import { I18n, TextPipe } from '../i18n/i18n';
import { TextKey } from '../i18n/languages';

type Filter = 'all' | 'income' | 'expense';

@Component({
  selector: 'app-dashboard-page',
  imports: [
    ConfirmDialog,
    LucideArrowDownLeft,
    LucideArrowUpRight,
    LucidePencil,
    LucidePlus,
    LucideTrash2,
    Options,
    SmoothHeight,
    TextPipe,
    TransactionDialog,
  ],
  templateUrl: './dashboard.html',
})
export class DashboardPage {
  private readonly service = inject(TransactionService);
  private readonly toasts = inject(ToastService);
  private readonly dialog = viewChild.required(TransactionDialog);
  private readonly confirmation = viewChild.required(ConfirmDialog);

  protected readonly i18n = inject(I18n);
  protected readonly user = inject(AccountService).user;
  protected readonly transactions = signal<Transaction[] | null>(null);
  protected readonly error = signal<TextKey | null>(null);
  protected readonly search = signal('');
  protected readonly filter = signal<Filter>('all');
  protected readonly filters = computed<Option<Filter>[]>(() => [
    { value: 'all', label: this.i18n.text('transactions.all') },
    { value: 'income', label: this.i18n.text('transactions.income') },
    { value: 'expense', label: this.i18n.text('transactions.expenses') },
  ]);
  protected readonly toDelete = signal<Transaction | null>(null);
  protected readonly deleting = signal(false);

  protected readonly summary = computed(() => summarize(this.transactions() ?? []));
  protected readonly visible = computed(() => {
    const text = this.search().trim().toLowerCase();
    const filter = this.filter();
    return (this.transactions() ?? []).filter(
      ({ value, description }) =>
        (filter === 'all' || (filter === 'income') === value > 0) &&
        (description.toLowerCase().includes(text) ||
          this.i18n.money(value).toLowerCase().includes(text)),
    );
  });
  protected readonly deletionText = computed(() => {
    const transaction = this.toDelete();
    if (!transaction) return '';
    const value = this.i18n.money(transaction.value);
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
        this.toasts.success('transactions.deleted');
        this.load();
      },
      error: (error: unknown) => {
        this.deleting.set(false);
        this.toasts.error(describeError(error));
      },
    });
  }
}
