import { Component, inject, input } from '@angular/core';
import { LucideLoaderCircle } from '@lucide/angular';

import { ServerStatusService } from '../core/server-status';
import { Logo } from './logo';

/** What the pages without a login have in common */
@Component({
  selector: 'app-public-page',
  imports: [Logo, LucideLoaderCircle],
  template: `
    <main class="mx-auto flex min-h-dvh flex-col justify-center gap-6 px-4 py-10" [class]="width()">
      <app-logo class="justify-center" />
      @if (isWakingUp()) {
        <p role="status" class="card flex items-center gap-3 px-4 py-3 text-sm text-body">
          <svg
            lucideLoaderCircle
            class="size-5 shrink-0 text-brand motion-safe:animate-spin"
            aria-hidden="true"
          ></svg>
          O servidor estava dormindo e está acordando. Isso pode levar cerca de um minuto.
        </p>
      }
      <section class="card p-6 sm:p-8">
        <h1 class="text-2xl font-bold text-heading">{{ heading() }}</h1>
        <p class="mt-1 mb-6 text-muted">{{ subheading() }}</p>
        <ng-content />
      </section>
    </main>
  `,
})
export class PublicPage {
  readonly heading = input.required<string>();
  readonly subheading = input.required<string>();
  readonly width = input('max-w-md');

  private readonly server = inject(ServerStatusService);
  protected readonly isWakingUp = this.server.isWakingUp;

  constructor() {
    this.server.wakeUp();
  }
}
