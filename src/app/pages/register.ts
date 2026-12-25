import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AccountForm } from '../components/account-form';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { Account, Credentials } from '../core/models';
import { ToastService } from '../core/toast';
import { TextPipe } from '../i18n/i18n';
import { TextKey } from '../i18n/languages';

@Component({
  selector: 'app-register-page',
  imports: [AccountForm, TextPipe],
  template: `
    <app-account-form
      class="fade-in block"
      [action]="'account.create' | text"
      [loading]="loading()"
      (save)="signUp($event)"
    />
  `,
})
export class RegisterPage {
  private readonly accounts = inject(AccountService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  protected readonly loading = signal(false);

  protected signUp(account: Account): void {
    this.loading.set(true);
    this.accounts.signUp(account).subscribe({
      next: ({ email }) => this.logIn({ email, password: account.password }),
      error: (error: unknown) => {
        this.loading.set(false);
        this.toasts.error(describeError(error));
      },
    });
  }

  private logIn(credentials: Credentials): void {
    this.accounts.login(credentials).subscribe({
      next: () => this.leave('/dashboard', 'account.created'),
      // It already exists, so trying again here would only say that the email is in use
      error: () => this.leave('/login', 'account.createdOnly'),
    });
  }

  private leave(page: string, text: TextKey): void {
    this.toasts.success(text);
    void this.router.navigate([page]);
  }
}
