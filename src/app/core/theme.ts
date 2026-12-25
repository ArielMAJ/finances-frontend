import { computed, effect, Injectable, signal } from '@angular/core';

import { createPreference } from './preference';

export type Theme = 'device' | 'light' | 'dark';

/** How long the colors take to change. The rest of it is in styles.css */
const CHANGE_MS = 320;

/** Light or dark. The first moment, before this runs, is in public/theme.js */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly preference = createPreference<Theme>('theme', ['device', 'light', 'dark']);
  private readonly device = matchMedia('(prefers-color-scheme: dark)');
  private readonly isDeviceDark = signal(this.device.matches);
  private timer?: ReturnType<typeof setTimeout>;

  readonly chosen = this.preference.value;
  readonly isDark = computed(() =>
    this.chosen() === 'device' ? this.isDeviceDark() : this.chosen() === 'dark',
  );

  constructor() {
    this.device.addEventListener('change', ({ matches }) => this.isDeviceDark.set(matches));
    effect(() => this.paint(this.isDark() ? 'dark' : 'light'));
  }

  choose(theme: Theme): void {
    this.preference.save(theme);
  }

  private paint(mode: 'light' | 'dark'): void {
    const { classList, dataset } = document.documentElement;
    if (dataset['mode'] === mode) return;
    classList.add('changing');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => classList.remove('changing'), CHANGE_MS + 50);
    dataset['mode'] = mode;
  }
}
