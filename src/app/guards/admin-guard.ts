import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LoginService } from '../services/login-service';

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  const login = inject(LoginService);

  if (!login.isLoggedIn) return router.createUrlTree(['/']);
  return login.isAdmin ? true : router.createUrlTree(['/valves']);
};