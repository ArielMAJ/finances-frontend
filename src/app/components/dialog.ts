import { Component, ElementRef, input, viewChild } from '@angular/core';
import { LucideX } from '@lucide/angular';

/** The dialog of the browser, which already keeps the focus inside and closes with Esc */
@Component({
  selector: 'app-dialog',
  imports: [LucideX],
  template: `
    <dialog
      #dialog
      closedby="any"
      aria-labelledby="dialog-heading"
      class="card m-auto w-[min(28rem,calc(100vw-2rem))] p-6 text-body backdrop:bg-black/60 max-sm:mb-4"
    >
      <div class="mb-5 flex items-center justify-between gap-4">
        <h2 id="dialog-heading" class="text-xl font-bold text-heading">{{ heading() }}</h2>
        <button type="button" class="button-icon -m-2" aria-label="Fechar" (click)="close()">
          <svg lucideX class="size-5" aria-hidden="true"></svg>
        </button>
      </div>
      <ng-content />
    </dialog>
  `,
})
export class Dialog {
  readonly heading = input.required<string>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  close(): void {
    this.dialog().nativeElement.close();
  }
}
