import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { Account, AccountUpdate, Credentials, Login, User } from './models';
import { SessionService } from './session';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly current = signal<User | null>(null);
  readonly user = this.current.asReadonly();

  login(credentials: Credentials): Observable<Login> {
    this.current.set(null);
    return this.http
      .post<Login>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(tap((login) => this.session.start(login)));
  }

  signUp(account: Account): Observable<User> {
    return this.http.post<User>(`${environment.apiUrl}/user/signup`, account);
  }

  load(): Observable<User> {
    return this.http
      .get<User>(`${environment.apiUrl}/user/me`)
      .pipe(tap((user) => this.current.set(user)));
  }

  update(account: AccountUpdate): Observable<User> {
    return this.http
      .put<User>(`${environment.apiUrl}/user/me`, account)
      .pipe(tap((user) => this.current.set(user)));
  }

  delete(currentPassword: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/user/me`, { body: { currentPassword } });
  }
}
