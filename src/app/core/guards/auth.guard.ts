import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.estaLogueado()) {
    router.navigate(['/login']);
    return false;
  }

  const rolesPermitidos = route.data['roles'] as Array<string>;
  
  // ✅ FIX: Agregamos "|| ''" para asegurar que siempre sea un string y no null
  const miRol = auth.obtenerRol() || ''; 

  if (rolesPermitidos && !rolesPermitidos.includes(miRol)) {
    console.warn(`Acceso denegado para el rol: ${miRol}`);
    
    // ✅ FIX: Aquí también aseguramos que miRol sea string
    const esAdministrativo = ['SISTEMAS', 'ADMIN', 'LECTURA'].includes(miRol);
    const redirection = esAdministrativo ? '/admin/dashboard' : '/alumno/estado-cuenta';

    router.navigate([redirection]);
    return false;
  }

  return true;
};