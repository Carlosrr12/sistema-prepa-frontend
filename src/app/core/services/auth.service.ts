import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:5000';
  private http = inject(HttpClient);
  private router = inject(Router);

  login(data: any) {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  guardarSesion(token: string, rol: string, usuario: string) {
    localStorage.setItem('token', token);
    localStorage.setItem('rol', rol);
    localStorage.setItem('usuario', usuario);
  }

  // ✅ Cambiamos el nombre y quitamos el Error
  cerrarSesion() {
    localStorage.clear(); // Borra token, rol y usuario de un golpe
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