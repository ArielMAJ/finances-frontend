import { Component } from '@angular/core';

import { Preferences } from './preferences';

/** The top of every page, with somebody logged in or not, so that it always looks the same */
@Component({
  selector: 'app-top-bar',
  imports: [Preferences],
  template: `
    <header class="border-b border-line bg-card">
      <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-2 md:min-h-16">
        <ng-content />
        <app-preferences class="ml-auto" />
        <ng-content select="[end]" />
      </div>
    </header>
  `,
  host: { class: 'block' },
})
export class TopBar {
  constructor() {
    // Who was at the end of a long form, such as the one of a new account, starts the next page at its top
    scrollTo({ top: 0, behavior: 'instant' });
  }
}
