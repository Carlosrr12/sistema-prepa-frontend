import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = localStorage.getItem('token'); // O authService.obtenerToken()

  // 1. Clonamos la petición y le agregamos el Header de Autorización
  let peticion = req;
  if (token) {
    peticion = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  // 2. Enviamos la petición y atrapamos cualquier error que devuelva Flask
  return next(peticion).pipe(
    catchError((error: HttpErrorResponse) => {
      
      // Si Flask nos batea porque el token venció o es inválido (Error 401)
      if (error.status === 401) {
        console.warn('⚠️ El servidor rechazó el token. Sesión expirada.');
        authService.cerrarSesion(); // Limpiamos todo
        router.navigate(['/login']); // Lo mandamos a loguearse de nuevo
      }

      // Dejamos que el error siga su camino por si otro componente necesita leerlo
      return throwError(() => error);
    })
  );
};