import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError, timeout } from 'rxjs';

import { environment } from '../../environments/environment';
import { describeError } from './errors';
import { SessionService } from './session';

/** The server sleeps when nobody uses it, and can take more than a minute to wake up */
const TIMEOUT = 120_000;

/** The cookie of the login only goes to our API */
export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(`${environment.apiUrl}/`)) return next(request);

  const session = inject(SessionService);
  const wasActive = session.isActive;

  return next(request.clone({ withCredentials: true })).pipe(
    timeout(TIMEOUT),
    catchError((error: unknown) => {
      if (wasActive && error instanceof HttpErrorResponse && error.status === 401)
        session.expire(describeError(error));
      return throwError(() => error);
    }),
  );
};
