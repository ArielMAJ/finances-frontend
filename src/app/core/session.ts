import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';

import { SESSION_EXPIRED } from './errors';
import { Login } from './models';
import { ToastService } from './toast';

interface Session {
  token: string;
  expiresAt: number;
}

const KEY = 'session';
/** Ends a bit earlier than the token, so a request doesn't leave with one that is about to expire */
const MARGIN = 5000;

const read = (): Session | null => {
  try {
    const session = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Session> | null;
    return typeof session?.token === 'string' && Number(session.expiresAt) > Date.now()
      ? (session as Session)
      : null;
  } catch {
    return null;
  }
};

const write = (session: Session | null) => {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    // Without storage, the login lasts until the page closes
  }
};

/** Keeps who is logged in, until the token expires */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly session = signal(read());
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.expireLater();
  }

  get token(): string | null {
    const session = this.session();
    return session && session.expiresAt > Date.now() ? session.token : null;
  }

  start({ token, expiresIn }: Login): void {
    this.save({ token, expiresAt: Date.now() + expiresIn - MARGIN });
    this.expireLater();
  }

  end(): void {
    clearTimeout(this.timer);
    this.save(null);
    void this.router.navigate(['/login']);
  }

  expire(): void {
    if (!this.session()) return;
    this.end();
    this.toasts.error(SESSION_EXPIRED);
  }

  private save(session: Session | null): void {
    this.session.set(session);
    write(session);
  }

  private expireLater(): void {
    clearTimeout(this.timer);
    const session = this.session();
    if (session) this.timer = setTimeout(() => this.expire(), session.expiresAt - Date.now());
  }
}
