import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, roleHome } from './auth.service';
import { Role } from '../models';

export const requireRole = (role: Role): CanActivateFn => (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.signedIn() && auth.user()?.role === role) {
    return true;
  }

  if (auth.signedIn()) {
    return router.createUrlTree([roleHome(auth.user()?.role)]);
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url }
  });
};
