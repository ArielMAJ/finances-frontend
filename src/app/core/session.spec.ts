import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { apiInterceptor } from './api.interceptor';
import { Login } from './models';
import { SessionService } from './session';
import { ToastService } from './toast';

const url = `${environment.apiUrl}/user/me`;

describe('session', () => {
  const setUp = () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    return {
      session: TestBed.inject(SessionService),
      http: TestBed.inject(HttpClient),
      server: TestBed.inject(HttpTestingController),
    };
  };

  beforeEach(() => localStorage.clear());

  it('sends the cookie only to the API', () => {
    const { http, server } = setUp();

    http.get(url).subscribe();
    http.get('https://example.com/').subscribe();

    expect(server.expectOne(url).request.withCredentials).toBe(true);
    expect(server.expectOne('https://example.com/').request.withCredentials).toBe(false);
  });

  it('never keeps the token in the page', () => {
    localStorage.setItem('session', JSON.stringify({ token: 'old' }));
    const { session } = setUp();
    session.start({ token: 'abc', expiresIn: 60_000 } as Login);

    expect(session.isActive).toBe(true);
    expect(Object.keys(localStorage)).toEqual(['sessionExpiresAt']);
    expect(localStorage.getItem('sessionExpiresAt')).toMatch(/^\d+$/);
  });

  it('ends when the API refuses the login', () => {
    const { session, http, server } = setUp();
    session.start({ expiresIn: 60_000 });

    http.get(url).subscribe({ error: () => undefined });
    server.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(session.isActive).toBe(false);
    expect(localStorage.length).toBe(0);
  });

  it('says when another login ended this one', () => {
    const { session, http, server } = setUp();
    const toast = vi.spyOn(TestBed.inject(ToastService), 'error');
    session.start({ expiresIn: 60_000 });

    http.get(url).subscribe({ error: () => undefined });
    server
      .expectOne(url)
      .flush(
        { detail: 'You logged in somewhere else.' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(session.isActive).toBe(false);
    expect(toast).toHaveBeenCalledWith('errors.replaced');
  });

  it('asks the API to remove the cookie on logout', () => {
    const { session, server } = setUp();
    session.start({ expiresIn: 60_000 });
    session.end();

    expect(session.isActive).toBe(false);
    expect(server.expectOne(`${environment.apiUrl}/auth/logout`).request.method).toBe('POST');
  });

  it('takes back a login that still works, and not one that expired', () => {
    localStorage.setItem('sessionExpiresAt', String(Date.now() + 60_000));
    expect(setUp().session.isActive).toBe(true);

    TestBed.resetTestingModule();
    localStorage.setItem('sessionExpiresAt', String(Date.now() - 1));
    expect(setUp().session.isActive).toBe(false);
  });
});
