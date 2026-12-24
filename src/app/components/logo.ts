import { Component } from '@angular/core';
import { LucideCircleDollarSign } from '@lucide/angular';

@Component({
  selector: 'app-logo',
  imports: [LucideCircleDollarSign],
  template: `
    <svg lucideCircleDollarSign class="size-8 text-brand" aria-hidden="true"></svg>
    <span class="text-lg font-bold tracking-tight text-heading">Finances Manager</span>
  `,
  host: { class: 'inline-flex items-center gap-2.5' },
})
export class Logo {}
