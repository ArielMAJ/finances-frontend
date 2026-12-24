import { Component, computed, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

import { describeError } from '../core/errors';
import { Transaction } from '../core/models';
import { formatMoney, parseMoney } from '../core/money';
import { ToastService } from '../core/toast';
import { TransactionService } from '../core/transaction.service';
import { Dialog } from './dialog';
import { Field } from './field';

type Kind = 'income' | 'expense';

const kinds: { value: Kind; label: string }[] = [
  { value: 'expense', label: 'Saída' },
  { value: 'income', label: 'Entrada' },
];

/** Adds a transaction, or changes the one that it opens with */
@Component({
  selector: 'app-transaction-dialog',
  imports: [Dialog, Field, ReactiveFormsModule],
  template: `
    <app-dialog [heading]="editing() ? 'Editar transação' : 'Nova transação'">
      <form [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-3">
        <fieldset class="mb-1 grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
          <legend class="sr-only">Tipo</legend>
          @for (kind of kinds; track kind.value) {
            <label
              class="cursor-pointer rounded-lg py-2 text-center font-medium text-muted transition-colors has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-red-600"
              [class]="
                kind.value === 'income' ? 'has-checked:bg-emerald-700' : 'has-checked:bg-red-700'
              "
            >
              <input type="radio" class="sr-only" formControlName="kind" [value]="kind.value" />
              {{ kind.label }}
            </label>
          }
        </fieldset>
        <app-field for="value" label="Valor" [control]="form.controls.value">
          <input
            id="value"
            inputmode="numeric"
            autocomplete="off"
            class="input text-2xl font-bold"
            formControlName="value"
            aria-describedby="value-hint"
            autofocus
            placeholder="R$ 0,00"
            (input)="mask($event)"
            (focus)="moveToEnd($event)"
            (click)="moveToEnd($event)"
          />
        </app-field>
        <app-field for="description" label="Descrição" [control]="form.controls.description">
          <input
            id="description"
            class="input"
            maxlength="100"
            autocomplete="off"
            placeholder="Mercado, salário..."
            formControlName="description"
            aria-describedby="description-hint"
          />
        </app-field>
        <button class="button-primary" [disabled]="loading()">
          {{ loading() ? 'Salvando...' : 'Salvar' }}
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
  protected readonly kinds = kinds;

  protected readonly form = new FormGroup({
    kind: new FormControl<Kind>('expense', { nonNullable: true }),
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
    this.form.reset({
      kind: transaction && transaction.value > 0 ? 'income' : 'expense',
      value: transaction ? formatMoney(Math.abs(transaction.value)) : '',
      description: transaction?.description ?? '',
    });
    this.dialog().open();
  }

  protected mask(event: Event): void {
    const value = parseMoney((event.target as HTMLInputElement).value);
    this.form.controls.value.setValue(formatMoney(value));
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

    const { kind, value, description } = this.form.getRawValue();
    const amount = parseMoney(value);
    const data = { value: kind === 'income' ? amount : -amount, description: description.trim() };
    const transaction = this.transaction();
    const request: Observable<unknown> = transaction
      ? this.transactions.update(transaction.id, data)
      : this.transactions.create(data);

    this.loading.set(true);
    request.subscribe({
      next: () => {
        this.loading.set(false);
        this.dialog().close();
        this.toasts.success(transaction ? 'Transação atualizada.' : 'Transação adicionada.');
        this.saved.emit();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.toasts.error(describeError(error));
      },
    });
  }
}
