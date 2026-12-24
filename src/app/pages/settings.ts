import { Component, inject, signal, viewChild } from '@angular/core';
import { of, switchMap } from 'rxjs';

import { AccountForm } from '../components/account-form';
import { ConfirmDialog } from '../components/confirm-dialog';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { Account } from '../core/models';
import { SessionService } from '../core/session';
import { ToastService } from '../core/toast';
import { TextPipe } from '../i18n/i18n';

@Component({
  selector: 'app-settings-page',
  imports: [AccountForm, ConfirmDialog, TextPipe],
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
        <button
          type="button"
          class="button-secondary text-expense!"
          (click)="confirmation().open()"
        >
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
    />
  `,
})
export class SettingsPage {
  private readonly accounts = inject(AccountService);
  private readonly session = inject(SessionService);
  private readonly toasts = inject(ToastService);
  protected readonly user = this.accounts.user;
  protected readonly loading = signal(false);
  protected readonly confirmation = viewChild.required(ConfirmDialog);

  protected update(account: Account): void {
    const { password } = account;
    const previousEmail = this.user()?.email;
    this.loading.set(true);
    this.accounts
      .update(account)
      .pipe(
        // The token has the e-mail in it, so a new e-mail needs a new token
        switchMap(({ email }) =>
          email === previousEmail ? of(null) : this.accounts.login({ email, password }),
        ),
        switchMap(() => this.accounts.load()),
      )
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.toasts.success('account.updated');
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected delete(): void {
    this.loading.set(true);
    this.accounts.delete().subscribe({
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
