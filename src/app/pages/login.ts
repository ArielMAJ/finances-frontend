import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Field } from '../components/field';
import { PublicPage } from '../components/public-page';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';

@Component({
  selector: 'app-login-page',
  imports: [Field, PublicPage, ReactiveFormsModule, RouterLink],
  template: `
    <app-public-page heading="Entrar" subheading="Acompanhe suas entradas, saídas e saldo.">
      <form [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-2">
        <app-field for="email" label="E-mail" [control]="form.controls.email">
          <input
            id="email"
            type="email"
            class="input"
            formControlName="email"
            autocomplete="username"
            aria-describedby="email-hint"
          />
        </app-field>
        <app-field for="password" label="Senha" [control]="form.controls.password">
          <input
            id="password"
            type="password"
            class="input"
            formControlName="password"
            autocomplete="current-password"
            aria-describedby="password-hint"
          />
        </app-field>
        @if (error(); as message) {
          <p role="alert" class="mb-2 text-sm font-medium text-expense">{{ message }}</p>
        }
        <button class="button-primary" [disabled]="loading()">
          {{ loading() ? 'Entrando...' : 'Entrar' }}
        </button>
      </form>
      <p class="mt-6 text-center text-sm">
        Ainda não tem uma conta?
        <a routerLink="/register" class="font-medium text-brand underline underline-offset-4"
          >Criar conta</a
        >
      </p>
    </app-public-page>
  `,
})
export class LoginPage {
  private readonly accounts = inject(AccountService);
  private readonly router = inject(Router);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;

    this.loading.set(true);
    this.error.set(null);
    this.accounts.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigate(['/dashboard']),
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(describeError(error));
      },
    });
  }
}
