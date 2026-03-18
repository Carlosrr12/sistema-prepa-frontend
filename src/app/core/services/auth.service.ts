import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
// ✅ 1. Importamos tu environment (Ajusta los ../ si tu carpeta está en otra ruta)
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // ✅ 2. Ahora toma la ruta base con todo y el /api automáticamente
  private apiUrl = environment.apiUrl; 
  private http = inject(HttpClient);
  private router = inject(Router);

  login(data: any) {
    // Esto ahora armará la ruta correcta: http://localhost:5000/api/login
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  guardarSesion(token: string, rol: string, usuario: string) {
    localStorage.setItem('token', token);
    localStorage.setItem('rol', rol);
    localStorage.setItem('usuario', usuario);
  }

  cerrarSesion() {
    localStorage.clear(); 
    this.router.navigate(['/login']);
  }

  obtenerRol() {
    return localStorage.getItem('rol');
  }

  obtenerToken() {
    return localStorage.getItem('token');
  }

  estaLogueado(): boolean {
    return !!localStorage.getItem('token');
  }
}