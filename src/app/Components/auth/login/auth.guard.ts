import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../auth.service';

export const authGuard: CanActivateFn = (route, state) => {

  const auth = inject(AuthService);
  const router = inject(Router);

  const rolEsperado = route.data['rol'];

  if (!auth.estaLogueado()) {
    router.navigate(['/login']);
    return false;
  }

  if (rolEsperado && auth.obtenerRol() !== rolEsperado) {
    router.navigate(['/login']);
    return false;
  }

  return true;
};