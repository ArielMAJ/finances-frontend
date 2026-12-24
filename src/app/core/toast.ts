import { Injectable, signal } from '@angular/core';

import { TextKey } from '../i18n/languages';

export interface Toast {
  id: number;
  kind: 'success' | 'error';
  text: TextKey;
}

/** Short messages that leave by themselves, or when the next one comes */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  private readonly list = signal<Toast[]>([]);
  readonly toasts = this.list.asReadonly();

  success(text: TextKey): void {
    this.show('success', text, 4000);
  }

  error(text: TextKey): void {
    this.show('error', text, 7000);
  }

  dismiss(id: number): void {
    this.list.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private show(kind: Toast['kind'], text: TextKey, duration: number): void {
    const id = this.nextId++;
    this.list.set([{ id, kind, text }]);
    setTimeout(() => this.dismiss(id), duration);
  }
}
