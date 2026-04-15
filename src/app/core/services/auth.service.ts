import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl; 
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

  // 🔥 FUNCIÓN DE CERRAR SESIÓN
  cerrarSesion() {
    const token = localStorage.getItem('token');
    
    if (token) {
      const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
      console.log("Enviando aviso de logout a Flask..."); 
      
      this.http.post(`${this.apiUrl}/logout`, {}, { headers }).subscribe({
        next: (res) => {
          console.log("✅ Flask respondió OK:", res); 
          this.limpiarYSalir();
        },
        error: (err) => {
          console.error("❌ Error de Flask al hacer logout:", err); 
          // 💡 TIP UX: Quité el alert(). Si falla el servidor, igual queremos 
          // sacar al usuario de la pantalla para que no se quede atascado.
          this.limpiarYSalir();
        }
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
    return localStorage.getItem('rol');
  }

  obtenerToken() {
    return localStorage.getItem('token');
  }

  // ✅ NUEVA FUNCIÓN SUPER SEGURA
  estaLogueado(): boolean {
    const token = localStorage.getItem('token');
    
    // 1. Si no hay token físico, no está logueado
    if (!token) return false;

    // 2. Revisamos si el token es válido y no ha expirado
    if (this.tokenExpirado(token)) {
      console.warn("⚠️ El token ha expirado o es inválido. Cerrando sesión por seguridad.");
      this.limpiarYSalir(); // Lo sacamos automáticamente
      return false;
    }

    return true;
  }

  // ✅ FUNCIÓN AUXILIAR: Decodifica el JWT y revisa la fecha 'exp'
  private tokenExpirado(token: string): boolean {
    try {
      // Un JWT tiene el formato: header.payload.signature
      const payloadBase64 = token.split('.')[1]; 
      
      // Decodificamos el payload de Base64 a un objeto JSON
      const decodedJson = atob(payloadBase64);
      const decodedToken = JSON.parse(decodedJson);

      // Si el token no tiene fecha de expiración, lo marcamos como inválido por seguridad
      if (!decodedToken.exp) {
        return true; 
      }

      // JWT guarda la expiración en segundos, JavaScript usa milisegundos
      const expirationDate = decodedToken.exp * 1000;
      const fechaActual = new Date().getTime();

      // ¿La fecha actual ya rebasó la fecha de expiración?
      return fechaActual > expirationDate;

    } catch (error) {
      // Si alguien inventó un token falso que no se puede decodificar, fallará aquí.
      // Retornamos 'true' (expirado/inválido) para bloquear el paso.
      return true;
    }
  }
} 