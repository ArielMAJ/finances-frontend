import { Component, inject } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';

import { Slide } from '../core/slide';
import { ThemeService } from '../core/theme';
import { TextPipe } from '../i18n/i18n';

/** A sun and a moon, with the thumb behind the mode that is on now */
@Component({
  selector: 'app-theme-switch',
  imports: [LucideMoon, LucideSun, Slide, TextPipe],
  template: `
    <button
      type="button"
      role="switch"
      class="block rounded-xl bg-track p-1"
      [attr.aria-checked]="isDark()"
      [attr.aria-label]="'app.preferences.darkMode' | text"
      (click)="choose(!isDark())"
    >
      <span
        #slide="slide"
        [appSlide]="isDark() ? 1 : 0"
        [count]="2"
        (chosen)="choose($event === 1)"
      >
        <span class="slide-thumb rounded-lg bg-thumb shadow-sm"></span>
        <span
          class="relative grid h-9 w-9 place-items-center text-heading transition-opacity duration-250"
          [class]="slide.shown() === 0 ? '' : 'opacity-65'"
        >
          <svg lucideSun class="size-4.5" aria-hidden="true"></svg>
        </span>
        <span
          class="relative grid h-9 w-9 place-items-center text-heading transition-opacity duration-250"
          [class]="slide.shown() === 1 ? '' : 'opacity-65'"
        >
          <svg lucideMoon class="size-4.5" aria-hidden="true"></svg>
        </span>
      </span>
    </button>
  `,
})
export class ThemeSwitch {
  private readonly theme = inject(ThemeService);
  protected readonly isDark = this.theme.isDark;

  protected choose(isDark: boolean): void {
    this.theme.choose(isDark ? 'dark' : 'light');
  }
}
