import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { LucideLogOut } from '@lucide/angular';
import { filter, map } from 'rxjs';

import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { SessionService } from '../core/session';
import { ToastService } from '../core/toast';
import { I18n, TextPipe } from '../i18n/i18n';
import { Logo } from './logo';
import { Option, Options } from './options';
import { Preferences } from './preferences';

type Page = 'dashboard' | 'settings';

/** The top of the pages of who is logged in */
@Component({
  selector: 'app-layout',
  imports: [Logo, LucideLogOut, Options, Preferences, RouterLink, RouterOutlet, TextPipe],
  template: `
    <header class="border-b border-line bg-card">
      <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-2">
        <a
          routerLink="/dashboard"
          class="mr-auto rounded-lg"
          [attr.aria-label]="('app.name' | text) + ': ' + ('app.nav.statement' | text)"
        >
          <app-logo class="max-[430px]:[&>span]:sr-only" />
        </a>
        <!-- On phones, in a row of its own -->
        <app-options
          class="max-md:order-last max-md:w-full md:mr-2 md:min-w-56"
          [label]="'app.nav.label' | text"
          [options]="pages()"
          [value]="page()"
          (valueChange)="open($event)"
        />
        <app-preferences />
        <button
          type="button"
          class="button-icon"
          [attr.aria-label]="'app.nav.logOut' | text"
          [title]="'app.nav.logOut' | text"
          (click)="logOut()"
        >
          <svg lucideLogOut class="size-5" aria-hidden="true"></svg>
        </button>
      </div>
    </header>
    <main class="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:pt-8">
      <router-outlet />
    </main>
  `,
})
export class Layout {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  protected readonly page = computed<Page>(() =>
    this.url().startsWith('/settings') ? 'settings' : 'dashboard',
  );
  protected readonly pages = computed<Option<Page>[]>(() => [
    { value: 'dashboard', label: this.i18n.text('app.nav.statement') },
    { value: 'settings', label: this.i18n.text('app.nav.account') },
  ]);

  constructor() {
    const toasts = inject(ToastService);
    inject(AccountService)
      .load()
      .subscribe({ error: (error: unknown) => toasts.error(describeError(error)) });
  }

  protected open(page: Page): void {
    void this.router.navigate([page]);
  }

  protected logOut(): void {
    this.session.end();
  }
}
