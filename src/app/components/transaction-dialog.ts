import { Component, computed, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

import { describeError } from '../core/errors';
import { Transaction } from '../core/models';
import { parseMoney } from '../core/money';
import { ToastService } from '../core/toast';
import { TransactionService } from '../core/transaction.service';
import { I18n, TextPipe } from '../i18n/i18n';
import { Dialog } from './dialog';
import { Field } from './field';
import { Option, Options } from './options';

type Kind = 'income' | 'expense';

/** Adds a transaction, or changes the one that it opens with */
@Component({
  selector: 'app-transaction-dialog',
  imports: [Dialog, Field, Options, ReactiveFormsModule, TextPipe],
  template: `
    <app-dialog [heading]="(editing() ? 'transactions.editTitle' : 'transactions.new') | text">
      <form
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid gap-3 tiny:grid-cols-2 tiny:sm:grid-cols-[1fr_1fr_auto] tiny:gap-2"
      >
        <app-options
          class="mb-1 tiny:col-span-full short:mb-0"
          [label]="'transactions.kind' | text"
          [options]="kinds()"
          [value]="kind()"
          (valueChange)="kind.set($event)"
        />
        <app-field
          for="value"
          [label]="'transactions.value' | text"
          [control]="form.controls.value"
        >
          <input
            id="value"
            inputmode="numeric"
            enterkeyhint="done"
            autocomplete="off"
            class="input text-2xl font-bold short:py-1.5 tiny:text-xl"
            formControlName="value"
            aria-describedby="value-hint"
            autofocus
            [placeholder]="i18n.money(0)"
            (input)="mask($event)"
            (focus)="moveToEnd($event)"
            (click)="moveToEnd($event)"
          />
        </app-field>
        <app-field
          for="description"
          [label]="'transactions.description' | text"
          [control]="form.controls.description"
        >
          <input
            id="description"
            class="input short:py-2"
            enterkeyhint="done"
            maxlength="100"
            autocomplete="off"
            [placeholder]="'transactions.example' | text"
            formControlName="description"
            aria-describedby="description-hint"
          />
        </app-field>
        <button
          class="button-primary tiny:col-span-full tiny:sm:col-span-1 tiny:sm:mt-6 tiny:sm:self-start"
          [disabled]="loading()"
        >
          {{ (loading() ? 'transactions.saving' : 'transactions.save') | text }}
        </button>
      </form>
    </app-dialog>
  `,
})
export class TransactionDialog {
  /** Tells that the list changed */
  readonly saved = output();

  private readonly transactions = inject(TransactionService);
  private readonly toasts = inject(ToastService);
  private readonly dialog = viewChild.required(Dialog);
  private readonly transaction = signal<Transaction | null>(null);
  protected readonly editing = computed(() => this.transaction() !== null);
  protected readonly loading = signal(false);
  protected readonly i18n = inject(I18n);
  protected readonly kind = signal<Kind>('expense');
  protected readonly kinds = computed<Option<Kind>[]>(() => [
    { value: 'expense', label: this.i18n.text('transactions.out'), thumb: 'bg-red-700' },
    { value: 'income', label: this.i18n.text('transactions.in'), thumb: 'bg-emerald-700' },
  ]);

  protected readonly form = new FormGroup({
    value: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        ({ value }) => (parseMoney(value) > 0 ? null : { required: true }),
      ],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: Validators.maxLength(100),
    }),
  });

  open(transaction: Transaction | null = null): void {
    this.transaction.set(transaction);
    this.kind.set(transaction && transaction.value > 0 ? 'income' : 'expense');
    this.form.reset({
      value: transaction ? this.i18n.money(Math.abs(transaction.value)) : '',
      description: transaction?.description ?? '',
    });
    this.dialog().open();
  }

  protected mask(event: Event): void {
    const value = parseMoney((event.target as HTMLInputElement).value);
    this.form.controls.value.setValue(this.i18n.money(value));
  }

  /** The digits enter from the right, so typing in the middle would give another value */
  protected moveToEnd(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.selectionStart === input.selectionEnd)
      input.setSelectionRange(input.value.length, input.value.length);
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;

    const { value, description } = this.form.getRawValue();
    const amount = parseMoney(value);
    const data = {
      value: this.kind() === 'income' ? amount : -amount,
      description: description.trim(),
    };
    const transaction = this.transaction();
    const request: Observable<unknown> = transaction
      ? this.transactions.update(transaction.id, data)
      : this.transactions.create(data);

    this.loading.set(true);
    request.subscribe({
      next: () => {
        this.loading.set(false);
        this.dialog().close();
        this.toasts.success(transaction ? 'transactions.updated' : 'transactions.added');
        this.saved.emit();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.toasts.error(describeError(error));
      },
    });
  }
}
