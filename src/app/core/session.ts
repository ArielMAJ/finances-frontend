import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';

import { environment } from '../../environments/environment';
import { TextKey } from '../i18n/languages';
import { Login } from './models';
import { ToastService } from './toast';

const KEY = 'sessionExpiresAt';
/** Where older versions kept the token */
const OLD_KEYS = ['session', 'token', 'expiresAt'];
/** Ends a bit earlier than the cookie, so a request doesn't leave with one that is about to expire */
const MARGIN = 5000;

const read = (): number => {
  try {
    OLD_KEYS.forEach((key) => localStorage.removeItem(key));
    return Number(localStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
};

const write = (expiresAt: number) => {
  try {
    if (expiresAt) localStorage.setItem(KEY, String(expiresAt));
    else localStorage.removeItem(KEY);
  } catch {
    // Without storage, the page asks for a new login when it reloads
  }
};

/**
 * Knows until when somebody is logged in. The token itself is in a cookie that only the API reads,
 * so no script of the page can take it.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly expiresAt = signal(read());
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.expireLater();
  }

  get isActive(): boolean {
    return this.expiresAt() > Date.now();
  }

  start({ expiresIn }: Login): void {
    this.save(Date.now() + expiresIn - MARGIN);
    this.expireLater();
  }

  /** Logs out: the page forgets the login, and the API removes the cookie */
  end(): void {
    this.forget();
    this.http.post<void>(`${environment.apiUrl}/auth/logout`, null).subscribe({
      error: () => this.toasts.error('errors.logOut'),
    });
  }

  /** The login no longer works, and the API may have said why */
  expire(reason: TextKey = 'errors.expired'): void {
    if (!this.expiresAt()) return;
    this.forget();
    this.toasts.error(reason === 'errors.replaced' ? reason : 'errors.expired');
  }

  private forget(): void {
    clearTimeout(this.timer);
    this.save(0);
    void this.router.navigate(['/login']);
  }

  private save(expiresAt: number): void {
    this.expiresAt.set(expiresAt);
    write(expiresAt);
  }

  private expireLater(): void {
    clearTimeout(this.timer);
    if (this.expiresAt())
      this.timer = setTimeout(() => this.expire(), this.expiresAt() - Date.now());
  }
}
