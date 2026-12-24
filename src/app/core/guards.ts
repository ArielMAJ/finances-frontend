import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from './session';

export const onlyLoggedIn: CanActivateFn = () =>
  inject(SessionService).isActive ? true : inject(Router).createUrlTree(['/login']);

export const onlyLoggedOut: CanActivateFn = () =>
  inject(SessionService).isActive ? inject(Router).createUrlTree(['/dashboard']) : true;
