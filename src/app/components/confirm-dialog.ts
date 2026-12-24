import { Component, input, output, viewChild } from '@angular/core';

import { Dialog } from './dialog';

@Component({
  selector: 'app-confirm-dialog',
  imports: [Dialog],
  template: `
    <app-dialog [heading]="heading()">
      <p>{{ text() }}</p>
      <div class="mt-6 flex justify-end gap-3">
        <button type="button" class="button-secondary" autofocus (click)="dialog().close()">
          Cancelar
        </button>
        <button
          type="button"
          class="button-primary"
          [disabled]="loading()"
          (click)="confirmed.emit()"
        >
          {{ loading() ? 'Aguarde...' : action() }}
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
