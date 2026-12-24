import { Component, computed, effect, input, output, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import { Account, User } from '../core/models';
import { TextPipe } from '../i18n/i18n';
import { Field } from './field';

const { required, min, max, minLength, maxLength, email, pattern } = Validators;

const sameAsPassword = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value === control.parent?.get('password')?.value ? null : { passwordsDoNotMatch: true };

/** Creates an account, or changes the one that is given */
@Component({
  selector: 'app-account-form',
  imports: [Field, ReactiveFormsModule, TextPipe],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="grid gap-x-5 gap-y-2 sm:grid-cols-2">
      <app-field for="name" [label]="'account.name' | text" [control]="form.controls.name">
        <input
          id="name"
          class="input"
          formControlName="name"
          autocomplete="name"
          aria-describedby="name-hint"
        />
      </app-field>
      <app-field for="email" [label]="'account.email' | text" [control]="form.controls.email">
        <input
          id="email"
          type="email"
          class="input"
          formControlName="email"
          autocomplete="email"
          aria-describedby="email-hint"
        />
      </app-field>
      <app-field for="age" [label]="'account.age' | text" [control]="form.controls.age">
        <input
          id="age"
          type="number"
          inputmode="numeric"
          class="input"
          formControlName="age"
          aria-describedby="age-hint"
        />
      </app-field>
      <app-field
        for="accountNumber"
        [label]="'account.number' | text"
        [control]="form.controls.accountNumber"
      >
        <input
          id="accountNumber"
          inputmode="numeric"
          class="input"
          formControlName="accountNumber"
          autocomplete="off"
          aria-describedby="accountNumber-hint"
        />
      </app-field>
      <app-field
        for="password"
        [label]="(user() ? 'account.newPassword' : 'account.password') | text"
        [hint]="(user() ? 'account.newPasswordHint' : 'account.passwordHint') | text"
        [control]="form.controls.password"
      >
        <input
          id="password"
          class="input"
          formControlName="password"
          autocomplete="new-password"
          aria-describedby="password-hint"
          [type]="passwordType()"
        />
      </app-field>
      <app-field
        for="confirmation"
        [label]="(user() ? 'account.repeatNew' : 'account.repeat') | text"
        [control]="form.controls.confirmation"
      >
        <input
          id="confirmation"
          class="input"
          formControlName="confirmation"
          autocomplete="new-password"
          aria-describedby="confirmation-hint"
          [type]="passwordType()"
        />
      </app-field>
      @if (user()) {
        <app-field
          class="sm:col-span-2"
          for="currentPassword"
          [label]="'account.current' | text"
          [hint]="'account.currentHint' | text"
          [control]="form.controls.currentPassword"
        >
          <input
            id="currentPassword"
            class="input"
            formControlName="currentPassword"
            autocomplete="current-password"
            aria-describedby="currentPassword-hint"
            [type]="passwordType()"
          />
        </app-field>
      }
      <label class="flex items-center gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          class="size-4 accent-red-700"
          [checked]="showPassword()"
          (change)="showPassword.set(!showPassword())"
        />
        {{ 'account.show' | text }}
      </label>
      <button class="button-primary mt-3 sm:col-span-2" [disabled]="loading()">
        {{ loading() ? ('app.wait' | text) : action() }}
      </button>
    </form>
  `,
})
export class AccountForm {
  readonly user = input<User | null>(null);
  readonly action = input.required<string>();
  readonly loading = input(false);
  readonly save = output<Account & { currentPassword: string }>();

  protected readonly showPassword = signal(false);
  protected readonly passwordType = computed(() => (this.showPassword() ? 'text' : 'password'));

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [required, minLength(2), maxLength(100)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [required, email, maxLength(100)],
    }),
    age: new FormControl<number | null>(null, [required, min(18), max(120), pattern(/^\d+$/)]),
    accountNumber: new FormControl<number | string>('', {
      nonNullable: true,
      validators: [required, min(1), pattern(/^\d{1,15}$/)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [required, minLength(8), maxLength(72)],
    }),
    confirmation: new FormControl('', {
      nonNullable: true,
      validators: [required, sameAsPassword],
    }),
    /** Only to change an account */
    currentPassword: new FormControl(
      { value: '', disabled: true },
      { nonNullable: true, validators: required },
    ),
  });

  constructor() {
    this.form.controls.password.valueChanges.subscribe(() =>
      this.form.controls.confirmation.updateValueAndValidity(),
    );
    effect(() => {
      const user = this.user();
      if (!user) return;
      const { password, confirmation, currentPassword } = this.form.controls;
      password.removeValidators(required);
      confirmation.removeValidators(required);
      currentPassword.enable();
      this.form.reset({ ...user, password: '', confirmation: '', currentPassword: '' });
    });
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;
    const { name, email, age, accountNumber, password, currentPassword } = this.form.getRawValue();
    this.save.emit({
      name: name.trim(),
      email: email.trim(),
      age: Number(age),
      accountNumber: Number(accountNumber),
      password,
      currentPassword,
    });
  }
}
