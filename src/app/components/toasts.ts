import { Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { LucideX } from '@lucide/angular';

import { ToastService } from '../core/toast';
import { TextPipe } from '../i18n/i18n';

@Component({
  selector: 'app-toasts',
  imports: [LucideX, TextPipe],
  template: `
    <div
      #list
      popover="manual"
      aria-live="polite"
      class="pointer-events-none fixed inset-x-4 top-auto bottom-24 in-data-short:top-[calc(var(--covered-top,0px)+0.5rem)] in-data-short:bottom-auto m-0 w-auto overflow-visible border-0 bg-transparent p-0 z-50 flex flex-col items-center gap-2 sm:right-6 sm:bottom-6 sm:left-auto sm:w-96 sm:items-end"
    >
      @for (toast of toasts(); track toast.id) {
        <div
          animate.enter="fade-in"
          class="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl py-2 pr-2 pl-4 text-white shadow-lg"
          [class]="toast.kind === 'success' ? 'bg-emerald-700' : 'bg-red-700'"
          [attr.role]="toast.kind === 'error' ? 'alert' : null"
        >
          <p class="flex-1 text-sm font-medium">{{ toast.text | text }}</p>
          <button
            type="button"
            [attr.aria-label]="'app.closeNotice' | text"
            class="grid size-9 place-items-center rounded-lg hover:bg-black/20"
            (click)="dismiss(toast.id)"
          >
            <svg lucideX class="size-4"></svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  private readonly service = inject(ToastService);
  protected readonly toasts = this.service.toasts;
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    // The last thing that opens is over the others, so a notice also shows over an open dialog
    effect(() => {
      const { nativeElement } = this.list();
      if (nativeElement.matches(':popover-open')) nativeElement.hidePopover();
      if (this.toasts().length) nativeElement.showPopover();
    });
  }

  protected dismiss(id: number): void {
    this.service.dismiss(id);
  }
}
