import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service'; // ✅ Ruta corregida a carpeta services

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Obtenemos el rol desde la data de la ruta (definida en app.routes.ts)
  const rolEsperado = route.data['rol'];

  if (!auth.estaLogueado()) {
    router.navigate(['/login']);
    return false;
  }

  // Verificamos si el usuario tiene el permiso necesario (ADMIN o ALUMNO)
  if (rolEsperado && auth.obtenerRol() !== rolEsperado) {
    // Si no tiene permiso, lo mandamos a su dashboard correspondiente
    const redirection = auth.obtenerRol() === 'ADMIN' ? '/admin/dashboard' : '/alumno/estado-cuenta';

    router.navigate([redirection]);
    return false;
  }

  return true;
};