import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { LucideCheck, LucideChevronDown, LucideGlobe } from '@lucide/angular';

import { ThemeService } from '../core/theme';
import { I18n, TextPipe } from '../i18n/i18n';
import { Language, languages } from '../i18n/languages';
import { Option, Options } from './options';
import { ThemeSwitch } from './theme-switch';

/** Always at hand: the language, and light or dark */
@Component({
  selector: 'app-preferences',
  imports: [LucideCheck, LucideChevronDown, LucideGlobe, Options, TextPipe, ThemeSwitch],
  templateUrl: './preferences.html',
  host: {
    class: 'relative flex items-center gap-2',
    '(document:pointerdown)': 'closeFromOutside($event)',
    '(focusout)': 'closeFromOutside($event)',
    '(keydown.escape)': 'close()',
  },
})
export class Preferences {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(ThemeService);
  protected readonly languages = languages;
  protected readonly isOpen = signal(false);
  protected readonly current = computed(
    () => languages.find(({ code }) => code === this.i18n.language()) ?? languages[0],
  );
  protected readonly themes = computed<Option<'device' | 'light' | 'dark'>[]>(() => [
    { value: 'device', label: this.i18n.text('app.preferences.automatic') },
    { value: 'light', label: this.i18n.text('app.preferences.light') },
    { value: 'dark', label: this.i18n.text('app.preferences.dark') },
  ]);

  protected choose(language: 'device' | Language): void {
    this.i18n.choose(language);
    this.close();
  }

  protected close(): void {
    if (!this.isOpen()) return;
    if (this.element.contains(document.activeElement))
      this.element.querySelector('button')?.focus();
    this.isOpen.set(false);
  }

  protected closeFromOutside(event: Event): void {
    const target = event instanceof FocusEvent ? event.relatedTarget : event.target;
    // Without a target, the focus only left the page or went to something that can't have it
    if (target instanceof Node && !this.element.contains(target)) this.isOpen.set(false);
  }
}
