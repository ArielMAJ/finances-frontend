import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { AccountForm } from '../components/account-form';
import { PublicPage } from '../components/public-page';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { Account } from '../core/models';
import { ToastService } from '../core/toast';

@Component({
  selector: 'app-register-page',
  imports: [AccountForm, PublicPage, RouterLink],
  template: `
    <app-public-page heading="Criar conta" subheading="Leva menos de um minuto." width="max-w-2xl">
      <app-account-form action="Criar conta" [loading]="loading()" (save)="signUp($event)" />
      <p class="mt-6 text-center text-sm">
        Já tem uma conta?
        <a routerLink="/login" class="font-medium text-brand underline underline-offset-4"
          >Entrar</a
        >
      </p>
    </app-public-page>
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
          this.toasts.success('Conta criada. Boas-vindas!');
          void this.router.navigate(['/dashboard']);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.toasts.error(describeError(error));
        },
      });
  }
}
