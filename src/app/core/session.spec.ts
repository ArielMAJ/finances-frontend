import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { apiInterceptor } from './api.interceptor';
import { SessionService } from './session';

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

  it('sends the token only to the API', () => {
    const { session, http, server } = setUp();
    session.start({ token: 'abc', expiresIn: 60_000 });

    http.get(url).subscribe();
    http.get('https://example.com/').subscribe();

    expect(server.expectOne(url).request.headers.get('Authorization')).toBe('Bearer abc');
    expect(server.expectOne('https://example.com/').request.headers.has('Authorization')).toBe(
      false,
    );
  });

  it('ends when the API refuses the token', () => {
    const { session, http, server } = setUp();
    session.start({ token: 'abc', expiresIn: 60_000 });

    http.get(url).subscribe({ error: () => undefined });
    server.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(session.token).toBeNull();
    expect(localStorage.getItem('session')).toBeNull();
  });

  it('does not take back a token that expired', () => {
    localStorage.setItem('session', JSON.stringify({ token: 'abc', expiresAt: Date.now() - 1 }));
    expect(setUp().session.token).toBeNull();
  });

  it('takes back one that still works', () => {
    localStorage.setItem(
      'session',
      JSON.stringify({ token: 'abc', expiresAt: Date.now() + 60_000 }),
    );
    expect(setUp().session.token).toBe('abc');
  });
});
