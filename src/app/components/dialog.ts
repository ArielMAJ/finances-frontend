import { Component, ElementRef, input, viewChild } from '@angular/core';
import { LucideX } from '@lucide/angular';

import { TextPipe } from '../i18n/i18n';

/**
 * The dialog of the browser, which already keeps the focus inside and closes with Esc.
 * On phones, one with fields stays at the top, with the same size and place for any keyboard.
 */
@Component({
  selector: 'app-dialog',
  imports: [LucideX, TextPipe],
  template: `
    <dialog
      #dialog
      closedby="any"
      aria-labelledby="dialog-heading"
      class="visible-area card m-auto w-[min(28rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain p-6 text-body backdrop:bg-black/60 open:fade-in max-sm:mb-4 compact:px-4 compact:py-3 low:w-[36rem]"
    >
      <div class="mb-5 flex items-center justify-between gap-4 compact:mb-1">
        <h2 id="dialog-heading" class="text-xl font-bold text-heading compact:text-lg">
          {{ heading() }}
        </h2>
        <button
          type="button"
          class="button-icon -m-2"
          [attr.aria-label]="'app.close' | text"
          (click)="close()"
        >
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
