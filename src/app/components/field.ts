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
    <label class="mb-1.5 block compact:mb-1 text-sm font-medium text-heading" [for]="for()">{{
      label()
    }}</label>
    <ng-content />
    <p
      class="mt-1 min-h-5 text-sm compact:col-start-2 compact:row-start-1 compact:mt-0 compact:mb-1 compact:text-right"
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
  // In the dialogs of phones, what is wrong goes beside the label, so that nothing below it moves
  host: {
    class:
      'block compact:grid compact:grid-cols-[auto_1fr] compact:gap-x-3 compact:[&>input]:col-span-full',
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
