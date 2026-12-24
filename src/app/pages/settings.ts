import { Component, inject, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { switchMap } from 'rxjs';

import { AccountForm } from '../components/account-form';
import { ConfirmDialog } from '../components/confirm-dialog';
import { Field } from '../components/field';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { Account, AccountUpdate } from '../core/models';
import { SessionService } from '../core/session';
import { ToastService } from '../core/toast';
import { TextPipe } from '../i18n/i18n';

@Component({
  selector: 'app-settings-page',
  imports: [AccountForm, ConfirmDialog, Field, ReactiveFormsModule, TextPipe],
  template: `
    <h1 class="mb-5 text-2xl font-bold text-heading">{{ 'account.mine' | text }}</h1>
    <div class="flex max-w-2xl flex-col gap-6">
      <section class="card p-6">
        <app-account-form
          [action]="'account.save' | text"
          [user]="user()"
          [loading]="loading()"
          (save)="update($event)"
        />
      </section>
      <section class="card p-6">
        <h2 class="text-lg font-bold text-heading">{{ 'account.delete' | text }}</h2>
        <p class="mt-1 mb-4">{{ 'account.deleteWarning' | text }}</p>
        <button type="button" class="button-secondary text-expense!" (click)="askToDelete()">
          {{ 'account.delete' | text }}
        </button>
      </section>
    </div>
    <app-confirm-dialog
      [heading]="'account.deleteQuestion' | text"
      [text]="'account.deleteForever' | text"
      [action]="'account.deleteConfirm' | text"
      [loading]="loading()"
      (confirmed)="delete()"
    >
      <app-field
        for="deletePassword"
        [label]="'account.current' | text"
        [hint]="'account.currentHint' | text"
        [control]="password"
      >
        <input
          id="deletePassword"
          type="password"
          class="input"
          autocomplete="current-password"
          aria-describedby="deletePassword-hint"
          [formControl]="password"
          (keydown.enter)="delete()"
        />
      </app-field>
    </app-confirm-dialog>
  `,
})
export class SettingsPage {
  private readonly accounts = inject(AccountService);
  private readonly session = inject(SessionService);
  private readonly toasts = inject(ToastService);
  protected readonly user = this.accounts.user;
  protected readonly loading = signal(false);
  protected readonly confirmation = viewChild.required(ConfirmDialog);

  protected readonly password = new FormControl('', {
    nonNullable: true,
    validators: Validators.required,
  });

  protected update({
    password,
    ...account
  }: Account & Pick<AccountUpdate, 'currentPassword'>): void {
    this.loading.set(true);
    this.accounts
      .update({ ...account, newPassword: password || null })
      .pipe(switchMap(() => this.accounts.load()))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.toasts.success('account.updated');
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected askToDelete(): void {
    this.password.reset();
    this.confirmation().open();
  }

  protected delete(): void {
    this.password.markAsTouched();
    if (this.password.invalid || this.loading()) return;
    this.loading.set(true);
    this.accounts.delete(this.password.value).subscribe({
      next: () => {
        this.confirmation().close();
        this.session.end();
        this.toasts.success('account.deleted');
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.loading.set(false);
    this.toasts.error(describeError(error));
  }
}
