import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from './session';

export const onlyLoggedIn: CanActivateFn = () =>
  inject(SessionService).token ? true : inject(Router).createUrlTree(['/login']);

export const onlyLoggedOut: CanActivateFn = () =>
  inject(SessionService).token ? inject(Router).createUrlTree(['/dashboard']) : true;
