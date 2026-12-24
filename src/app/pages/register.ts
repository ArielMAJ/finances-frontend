import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';

import { AccountForm } from '../components/account-form';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { Account } from '../core/models';
import { ToastService } from '../core/toast';
import { TextPipe } from '../i18n/i18n';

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
    this.accounts
      .signUp(account)
      .pipe(switchMap(({ email }) => this.accounts.login({ email, password: account.password })))
      .subscribe({
        next: () => {
          this.toasts.success('account.created');
          void this.router.navigate(['/dashboard']);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.toasts.error(describeError(error));
        },
      });
  }
}
