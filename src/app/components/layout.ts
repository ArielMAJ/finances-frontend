import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideLogOut, LucideReceiptText, LucideUserRound } from '@lucide/angular';

import { AccountService } from '../core/account.service';
import { describeError } from '../core/errors';
import { SessionService } from '../core/session';
import { ToastService } from '../core/toast';
import { Logo } from './logo';

/** The top of the pages of who is logged in */
@Component({
  selector: 'app-layout',
  imports: [
    Logo,
    LucideLogOut,
    LucideReceiptText,
    LucideUserRound,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  template: `
    <header class="border-b border-line bg-card">
      <div class="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
        <a routerLink="/dashboard" class="mr-auto" aria-label="Finances Manager, ir para o extrato">
          <app-logo class="max-[430px]:[&>span]:sr-only" />
        </a>
        <nav class="flex gap-1" aria-label="Principal">
          <a
            routerLink="/dashboard"
            routerLinkActive="bg-hover text-heading"
            ariaCurrentWhenActive="page"
            class="flex items-center gap-2 rounded-xl px-3 py-2 font-medium text-muted transition-colors hover:text-heading"
          >
            <svg lucideReceiptText class="size-5" aria-hidden="true"></svg>
            Extrato
          </a>
          <a
            routerLink="/settings"
            routerLinkActive="bg-hover text-heading"
            ariaCurrentWhenActive="page"
            class="flex items-center gap-2 rounded-xl px-3 py-2 font-medium text-muted transition-colors hover:text-heading"
          >
            <svg lucideUserRound class="size-5" aria-hidden="true"></svg>
            Conta
          </a>
        </nav>
        <button type="button" class="button-icon" aria-label="Sair" title="Sair" (click)="logOut()">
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

  constructor() {
    const toasts = inject(ToastService);
    inject(AccountService)
      .load()
      .subscribe({ error: (error: unknown) => toasts.error(describeError(error)) });
  }

  protected logOut(): void {
    this.session.end();
  }
}
