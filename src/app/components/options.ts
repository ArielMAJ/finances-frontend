import { Component, computed, ElementRef, inject, input, model } from '@angular/core';

import { Slide } from '../core/slide';

export interface Option<T extends string> {
  value: T;
  label: string;
  /** Behind it while it is chosen */
  thumb?: string;
}

/** A few options, one of them chosen. With two, a press anywhere changes to the other. */
@Component({
  selector: 'app-options',
  imports: [Slide],
  template: `
    <div
      #slide="slide"
      [appSlide]="index()"
      [count]="options().length"
      (chosen)="choose($event)"
      (keydown)="move($event)"
      role="none"
    >
      <span
        class="slide-thumb rounded-lg shadow-sm transition-colors"
        [class]="options()[slide.shown()].thumb ?? 'bg-thumb'"
      ></span>
      @for (option of options(); track option.value; let i = $index) {
        <button
          type="button"
          role="radio"
          class="relative min-h-10 rounded-lg px-1.5 font-medium whitespace-nowrap transition-[color,opacity] duration-250"
          [class]="
            slide.shown() !== i
              ? 'text-heading opacity-70 hover:opacity-100'
              : option.thumb
                ? 'text-white'
                : 'text-heading'
          "
          [attr.aria-checked]="index() === i"
          [tabindex]="index() === i ? 0 : -1"
          (click)="press(i)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
  host: {
    class: 'block rounded-xl bg-track p-1',
    role: 'radiogroup',
    '[attr.aria-label]': 'label()',
  },
})
export class Options<T extends string> {
  readonly label = input.required<string>();
  readonly options = input.required<Option<T>[]>();
  readonly value = model.required<T>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly index = computed(() =>
    Math.max(
      0,
      this.options().findIndex(({ value }) => value === this.value()),
    ),
  );

  protected choose(index: number): void {
    this.value.set(this.options()[index].value);
  }

  protected press(index: number): void {
    this.choose(this.options().length === 2 ? 1 - this.index() : index);
  }

  protected move(event: KeyboardEvent): void {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const { length } = this.options();
    const next = (this.index() + step + length) % length;
    this.choose(next);
    this.element.querySelectorAll<HTMLElement>('[role=radio]')[next].focus();
  }
}
