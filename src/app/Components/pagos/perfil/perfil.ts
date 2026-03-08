import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './perfil.html',
  styleUrls: ['./perfil.css']
})
export class PerfilComponent implements OnInit {
  private http = inject(HttpClient);

  // Variables de Información Personal
  nombreUsuario: string = ''; 
  correoUsuario: string = '';
  correoOriginal: string = ''; // Para saber a quién buscar en la BD si cambias el correo
  puestoUsuario: string = 'Administrativo';
  iniciales: string = '';

  // Variables de Contraseña
  passActual: string = '';
  passNueva: string = '';
  
  // Estados Independientes
  mensajeInfo: string = '';
  cargandoInfo: boolean = false;
  
  mensajePass: string = '';
  cargandoPass: boolean = false;

  ngOnInit() {
    const nombreGuardado = localStorage.getItem('usuario_nombre');
    if (nombreGuardado) this.nombreUsuario = nombreGuardado;
    
    const correoGuardado = localStorage.getItem('usuario_correo');
    if (correoGuardado) {
      this.correoUsuario = correoGuardado;
      this.correoOriginal = correoGuardado; // Guardamos el original
    }

    this.actualizarIniciales();
  }

  actualizarIniciales() {
    if (this.nombreUsuario) {
      this.iniciales = this.nombreUsuario.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    } else {
      this.iniciales = 'AD';
    }
  }

  // ==========================================
  // FUNCIÓN 1: GUARDAR SOLO INFORMACIÓN
  // ==========================================
  guardarInfoPersonal() {
    if (!this.nombreUsuario || !this.correoUsuario) {
      this.mensajeInfo = '⚠️ El nombre y el correo son obligatorios.';
      return;
    }

    this.cargandoInfo = true;
    this.mensajeInfo = '';
    this.actualizarIniciales();

    const payload = {
      correoActual: this.correoOriginal,
      nombre: this.nombreUsuario,
      correo: this.correoUsuario,
      puesto: this.puestoUsuario
    };

    this.http.put(`${environment.apiUrl}/actualizar_perfil`, payload).subscribe({
      next: (res: any) => {
        this.cargandoInfo = false;
        if (res.status === 'success') {
           this.mensajeInfo = '✅ ' + res.mensaje;
           
           // Actualizamos la memoria del navegador para que no se pierda al recargar
           localStorage.setItem('usuario_nombre', this.nombreUsuario);
           localStorage.setItem('usuario_correo', this.correoUsuario);
           this.correoOriginal = this.correoUsuario; // Actualizamos el pivote

           setTimeout(() => this.mensajeInfo = '', 4000);
        }
      },
      error: (err) => {
        this.cargandoInfo = false;
        this.mensajeInfo = '❌ ' + (err.error?.mensaje || 'Error al actualizar información.');
      }
    });
  }

  // ==========================================
  // FUNCIÓN 2: GUARDAR SOLO CONTRASEÑA
  // ==========================================
  actualizarPassword() {
    if (!this.passActual || !this.passNueva) {
      this.mensajePass = '⚠️ Llena los campos de contraseña para actualizar.';
      return;
    }

    this.cargandoPass = true;
    this.mensajePass = '';

    const payload = {
      correoUsuario: this.correoOriginal, 
      passActual: this.passActual,
      passNueva: this.passNueva
    };

    // ✅ CORRECCIÓN: Ahora usa la variable global de environment
    this.http.post(`${environment.apiUrl}/actualizar_password`, payload).subscribe({
      next: (res: any) => {
        this.cargandoPass = false;
        if (res.status === 'success') {
           this.mensajePass = '✅ ' + res.mensaje;
           this.passActual = ''; 
           this.passNueva = '';
           setTimeout(() => this.mensajePass = '', 4000);
        }
      },
      error: (err) => {
        this.cargandoPass = false;
        this.mensajePass = '❌ ' + (err.error?.mensaje || 'Error al actualizar contraseña.');
      }
    });
  }
}   