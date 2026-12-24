import { computed, effect, inject, Injectable, Pipe, PipeTransform, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

import { createPreference } from '../core/preference';
import { detectLanguage } from './detect';
import { Language, languages, Message, TextKey, texts } from './languages';

const codes = languages.map(({ code }) => code);

/** The language of the app, and everything that depends on it */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly transloco = inject(TranslocoService);
  private readonly preference = createPreference<'device' | Language>('language', [
    'device',
    ...codes,
  ]);
  readonly chosen = this.preference.value;
  private readonly ofDevice = detectLanguage(
    codes,
    navigator.languages,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  private readonly wanted = computed(() => {
    const chosen = this.chosen();
    return chosen === 'device' ? this.ofDevice : chosen;
  });
  private readonly current = signal(this.wanted());

  readonly language = this.current.asReadonly();

  private readonly numbers = computed(
    () =>
      new Intl.NumberFormat(this.language(), {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        useGrouping: true,
      }),
  );
  private readonly dates = computed(
    () =>
      new Intl.DateTimeFormat(this.language(), {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
  );

  constructor() {
    for (const code of codes) this.transloco.setTranslation(texts[code], code);
    // Screen readers choose the voice by it, and browsers stop offering to translate
    effect(() => (document.documentElement.lang = this.language()));
    effect(() => {
      if (this.wanted() !== this.current()) void this.change();
    });
  }

  choose(language: 'device' | Language): void {
    this.preference.save(language);
  }

  text(key: TextKey, params?: Message['params']): string {
    return this.transloco.translate(key, params, this.language());
  }

  /** With the symbol always before, so that typing goes on at the end in every language */
  money(value: number): string {
    return `${value < 0 ? '-' : ''}R$\u00a0${this.numbers().format(Math.abs(value))}`;
  }

  date(value: string): string {
    return this.dates().format(new Date(value));
  }

  /** The texts fade out, change, and come back */
  private async change(): Promise<void> {
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isStill) {
      await document.body.animate({ opacity: [1, 0] }, { duration: 110, fill: 'forwards' })
        .finished;
    }
    this.current.set(this.wanted());
    for (const animation of document.body.getAnimations()) animation.cancel();
    if (!isStill) document.body.animate({ opacity: [0, 1] }, { duration: 220 });
  }
}

/** `{{ 'account.logIn' | text }}`. Not pure, so that it changes with the language */
@Pipe({ name: 'text', pure: false })
export class TextPipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(key: TextKey, params?: Message['params']): string {
    return this.i18n.text(key, params);
  }
}
