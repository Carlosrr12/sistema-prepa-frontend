import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { BehaviorSubject } from 'rxjs'; // 🔥 IMPORTAMOS BEHAVIORSUBJECT

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl; 
  private http = inject(HttpClient);
  private router = inject(Router);

  // 🔥 1. CREAMOS EL "ALTAVOZ" (BehaviorSubject)
  // Inicia con el valor que haya en localStorage (o 'Usuario' si está vacío)
  private nombreUsuarioSource = new BehaviorSubject<string>(localStorage.getItem('usuario_nombre') || 'Usuario');
  
  // Esto es lo que los componentes van a "escuchar"
  public nombreUsuario$ = this.nombreUsuarioSource.asObservable();

  login(data: any) {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  guardarSesion(token: string, rol: string, nombre: string, correo: string) {
    localStorage.setItem('token', token);
    localStorage.setItem('usuario_rol', rol);
    localStorage.setItem('usuario_nombre', nombre);
    localStorage.setItem('usuario_correo', correo);
    
    // 🔥 Avisamos a toda la app del nombre al iniciar sesión
    this.nombreUsuarioSource.next(nombre); 
  }

  // 🔥 2. NUEVA FUNCIÓN PARA ACTUALIZAR EL NOMBRE EN TIEMPO REAL
  actualizarNombreGlobal(nuevoNombre: string) {
    localStorage.setItem('usuario_nombre', nuevoNombre);
    this.nombreUsuarioSource.next(nuevoNombre); // ¡Hace sonar el altavoz!
  }

  cerrarSesion() {
    const token = localStorage.getItem('token');
    if (token) {
      const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
      this.http.post(`${this.apiUrl}/logout`, {}, { headers }).subscribe({
        next: () => this.limpiarYSalir(),
        error: () => this.limpiarYSalir()
      });
    } else {
      this.limpiarYSalir();
    }
  }

  private limpiarYSalir() {
    localStorage.clear(); 
    this.router.navigate(['/login']);
  }

  obtenerRol() {
    return localStorage.getItem('usuario_rol') || localStorage.getItem('rol');
  }

  obtenerToken() {
    return localStorage.getItem('token');
  }

  estaLogueado(): boolean {
    const token = localStorage.getItem('token');
    if (!token) return false;

    if (this.tokenExpirado(token)) {
      this.limpiarYSalir(); 
      return false;
    }
    return true;
  }

  private tokenExpirado(token: string): boolean {
    try {
      const payloadBase64 = token.split('.')[1]; 
      const decodedJson = atob(payloadBase64);
      const decodedToken = JSON.parse(decodedJson);

      if (!decodedToken.exp) return true; 

      const expirationDate = decodedToken.exp * 1000;
      const fechaActual = new Date().getTime();

      return fechaActual > expirationDate;
    } catch (error) {
      return true;
    }
  }
}