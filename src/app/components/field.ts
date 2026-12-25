import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';

import { TextPipe } from '../i18n/i18n';
import { Message } from '../i18n/languages';

const describe = ({ errors }: AbstractControl): Message | null => {
  if (!errors) return null;
  if (errors['required']) return { key: 'errors.required' };
  if (errors['email']) return { key: 'errors.email' };
  if (errors['pattern']) return { key: 'errors.numbersOnly' };
  if (errors['min']) return { key: 'errors.min', params: { min: errors['min'].min } };
  if (errors['max']) return { key: 'errors.max', params: { max: errors['max'].max } };
  if (errors['minlength'])
    return { key: 'errors.minLength', params: { length: errors['minlength'].requiredLength } };
  if (errors['maxlength'])
    return { key: 'errors.maxLength', params: { length: errors['maxlength'].requiredLength } };
  return { key: 'errors.different' };
};

/** A label, the input that goes inside, and what is wrong with it */
@Component({
  selector: 'app-field',
  imports: [TextPipe],
  template: `
    <label
      class="mb-1.5 block short:mb-1 tiny:max-sm:mb-0 text-sm font-medium text-heading"
      [for]="for()"
      >{{ label() }}</label
    >
    <ng-content />
    <p
      class="mt-1 min-h-5 text-sm transition-[min-height,margin] duration-200 short:mt-0 short:min-h-0 tiny:text-xs tiny:max-sm:col-start-2"
      [class]="error() ? 'text-expense' : 'text-muted'"
      [id]="for() + '-hint'"
    >
      @if (error(); as message) {
        {{ message.key | text: message.params }}
      } @else {
        {{ hint() }}
      }
    </p>
  `,
  // On a phone with little height, the label goes beside its input, and the fields stay in one column
  host: {
    class: 'block tiny:max-sm:grid tiny:max-sm:grid-cols-[6rem_1fr] tiny:max-sm:items-center',
  },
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
