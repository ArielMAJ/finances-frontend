import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';

import { environment } from '../../environments/environment';

/** How long to wait before telling that the server is waking up */
const PATIENCE = 2500;

/** Wakes the server up as soon as the page opens, and tells when that takes long */
@Injectable({ providedIn: 'root' })
export class ServerStatusService {
  private readonly http = inject(HttpClient);
  private readonly slow = signal(false);
  private asked = false;
  readonly isWakingUp = this.slow.asReadonly();

  wakeUp(): void {
    if (this.asked) return;
    this.asked = true;
    const timer = setTimeout(() => this.slow.set(true), PATIENCE);
    const finish = () => {
      clearTimeout(timer);
      this.slow.set(false);
    };
    this.http.get(`${environment.apiUrl}/health`).subscribe({ next: finish, error: finish });
  }
}
