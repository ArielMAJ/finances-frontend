import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { I18n } from './i18n';
import { TextKey } from './languages';

/** The titles of the routes are keys, so the one of the tab also changes with the language */
@Injectable()
export class TranslatedTitle extends TitleStrategy {
  private readonly key = signal<TextKey | null>(null);

  constructor() {
    super();
    const i18n = inject(I18n);
    const title = inject(Title);
    effect(() => {
      const key = this.key();
      title.setTitle([...(key ? [i18n.text(key)] : []), i18n.text('app.name')].join(' | '));
    });
  }

  updateTitle(snapshot: RouterStateSnapshot): void {
    this.key.set((this.buildTitle(snapshot) as TextKey | undefined) ?? null);
  }
}
