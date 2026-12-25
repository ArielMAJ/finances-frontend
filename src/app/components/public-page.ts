import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { LucideLoaderCircle } from '@lucide/angular';
import { filter, map } from 'rxjs';

import { ServerStatusService } from '../core/server-status';
import { SmoothHeight } from '../core/smooth-height';
import { I18n, TextPipe } from '../i18n/i18n';
import { Logo } from './logo';
import { Option, Options } from './options';
import { Preferences } from './preferences';

type Page = 'login' | 'register';

/** Around the login and the new account, which are the two sides of a switch */
@Component({
  selector: 'app-public-page',
  imports: [Logo, LucideLoaderCircle, Options, Preferences, RouterOutlet, SmoothHeight, TextPipe],
  template: `
    <div class="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-4">
      <!-- Over a card, as in the top of the other pages, so that the switch has the same colors -->
      <header class="flex justify-end">
        <app-preferences class="card p-1" />
      </header>
      <main class="my-auto py-8">
        <h1 class="text-center"><app-logo /></h1>
        <p class="mt-2 mb-6 text-center text-muted">{{ 'account.pitch' | text }}</p>
        <div appSmoothHeight>
          <div class="flow-root">
            @if (isWakingUp()) {
              <p
                role="status"
                animate.enter="fade-in"
                class="card mb-4 flex items-center gap-3 px-4 py-3 text-sm text-body"
              >
                <svg
                  lucideLoaderCircle
                  class="size-5 shrink-0 text-brand motion-safe:animate-spin"
                  aria-hidden="true"
                ></svg>
                {{ 'app.wakingUp' | text }}
              </p>
            }
          </div>
        </div>
        <section class="card p-5 sm:p-7">
          <app-options
            class="mb-6"
            [label]="'account.enterOrCreate' | text"
            [options]="pages()"
            [value]="page()"
            (valueChange)="open($event)"
          />
          <div appSmoothHeight>
            <div class="flow-root"><router-outlet /></div>
          </div>
        </section>
      </main>
    </div>
  `,
})
export class PublicPage {
  private readonly router = inject(Router);
  private readonly server = inject(ServerStatusService);
  private readonly i18n = inject(I18n);
  protected readonly isWakingUp = this.server.isWakingUp;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  protected readonly page = computed<Page>(() =>
    this.url().startsWith('/register') ? 'register' : 'login',
  );
  protected readonly pages = computed<Option<Page>[]>(() => [
    { value: 'login', label: this.i18n.text('account.logIn') },
    { value: 'register', label: this.i18n.text('account.create') },
  ]);

  constructor() {
    this.server.wakeUp();
  }

  protected open(page: Page): void {
    void this.router.navigate([page]);
  }
}
