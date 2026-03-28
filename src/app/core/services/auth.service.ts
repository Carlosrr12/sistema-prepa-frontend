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

  // 🔥 FUNCIÓN DE CERRAR SESIÓN (CON RASTREADORES DE ERRORES)
  cerrarSesion() {
    const token = localStorage.getItem('token');
    
    if (token) {
      const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
      
      console.log("Enviando aviso de logout a Flask..."); // Rastreador 1
      
      // Llamada al backend para registrar la salida
      this.http.post(`${this.apiUrl}/logout`, {}, { headers }).subscribe({
        next: (res) => {
          console.log("✅ Flask respondió OK:", res); // Rastreador 2
          this.limpiarYSalir();
        },
        error: (err) => {
          console.error("❌ Error de Flask al hacer logout:", err); // Rastreador 3
          alert("Falló la conexión con Flask al cerrar sesión. Revisa la consola F12.");
          this.limpiarYSalir();
        }
      });
    } else {
      this.limpiarYSalir();
    }
  }

  // Función auxiliar privada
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

  estaLogueado(): boolean {
    return !!localStorage.getItem('token');
  }
}