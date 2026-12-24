import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { Field } from '../components/field';
import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { TextPipe } from '../i18n/i18n';
import { TextKey } from '../i18n/languages';

@Component({
  selector: 'app-login-page',
  imports: [Field, ReactiveFormsModule, TextPipe],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="fade-in flex flex-col gap-2">
      <app-field for="email" [label]="'account.email' | text" [control]="form.controls.email">
        <input
          id="email"
          type="email"
          class="input"
          formControlName="email"
          autocomplete="username"
          aria-describedby="email-hint"
        />
      </app-field>
      <app-field
        for="password"
        [label]="'account.password' | text"
        [control]="form.controls.password"
      >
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
        <p role="alert" animate.enter="fade-in" class="mb-2 text-sm font-medium text-expense">
          {{ message | text }}
        </p>
      }
      <button class="button-primary" [disabled]="loading()">
        {{ (loading() ? 'account.loggingIn' : 'account.logIn') | text }}
      </button>
    </form>
  `,
})
export class LoginPage {
  private readonly accounts = inject(AccountService);
  private readonly router = inject(Router);
  protected readonly loading = signal(false);
  protected readonly error = signal<TextKey | null>(null);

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
