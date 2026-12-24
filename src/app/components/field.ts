import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';

const describe = (control: AbstractControl): string | null => {
  const errors = control.errors;
  if (!errors) return null;
  if (errors['required']) return 'Preencha este campo.';
  if (errors['email']) return 'O e-mail é inválido.';
  if (errors['min']) return `O mínimo é ${errors['min'].min}.`;
  if (errors['max']) return `O máximo é ${errors['max'].max}.`;
  if (errors['minlength'])
    return `Use pelo menos ${errors['minlength'].requiredLength} caracteres.`;
  if (errors['maxlength']) return `Use no máximo ${errors['maxlength'].requiredLength} caracteres.`;
  if (errors['passwordsDoNotMatch']) return 'As senhas não são iguais.';
  return 'Valor inválido.';
};

/** A label, the input that goes inside, and what is wrong with it */
@Component({
  selector: 'app-field',
  template: `
    <label class="mb-1.5 block text-sm font-medium text-heading" [for]="for()">{{ label() }}</label>
    <ng-content />
    <p
      class="mt-1 min-h-5 text-sm"
      [class]="error() ? 'text-expense' : 'text-muted'"
      [id]="for() + '-hint'"
    >
      {{ error() ?? hint() }}
    </p>
  `,
  host: { class: 'block' },
})
export class Field {
  readonly for = input.required<string>();
  readonly label = input.required<string>();
  readonly control = input.required<AbstractControl>();
  readonly hint = input('');

  private readonly events = toSignal(
    toObservable(this.control).pipe(switchMap((control) => control.events.pipe(startWith(null)))),
  );
  protected readonly error = computed(() => {
    this.events();
    return this.control().touched ? describe(this.control()) : null;
  });
}
