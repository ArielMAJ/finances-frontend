import { Component, input, output, viewChild } from '@angular/core';

import { TextPipe } from '../i18n/i18n';
import { Dialog } from './dialog';

@Component({
  selector: 'app-confirm-dialog',
  imports: [Dialog, TextPipe],
  template: `
    <app-dialog [heading]="heading()">
      <p class="mb-4 compact:mb-2">{{ text() }}</p>
      <ng-content />
      <div class="mt-4 flex compact:mt-3 justify-end gap-3">
        <button type="button" class="button-secondary" autofocus (click)="dialog().close()">
          {{ 'app.cancel' | text }}
        </button>
        <button
          type="button"
          class="button-primary"
          [disabled]="loading()"
          (click)="confirmed.emit()"
        >
          {{ loading() ? ('app.wait' | text) : action() }}
        </button>
      </div>
    </app-dialog>
  `,
})
export class ConfirmDialog {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly action = input.required<string>();
  readonly loading = input(false);
  readonly confirmed = output();
  protected readonly dialog = viewChild.required(Dialog);

  open(): void {
    this.dialog().open();
  }

  close(): void {
    this.dialog().close();
  }
}
