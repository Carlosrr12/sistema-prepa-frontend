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

  // Variables de Usuario
  nombreUsuario: string = ''; 
  correoUsuario: string = '';
  correoOriginal: string = ''; 
  puestoUsuario: string = 'Administrativo'; // Valor por defecto visual
  rolUsuario: string = ''; 
  iniciales: string = '';
  verPassActual: boolean = false;
  verPassNueva: boolean = false;

  // Variables de Formulario de Contraseña
  passActual: string = '';
  passNueva: string = '';
  
  // Estados de Carga
  cargandoInfo: boolean = false;
  cargandoPass: boolean = false;

  ngOnInit() {
    // 1. Recuperamos los datos del almacenamiento local
    const nombre = localStorage.getItem('usuario_nombre');
    const correo = localStorage.getItem('usuario_correo');
    
    /** * 🔍 CORRECCIÓN DEL ROL: 
     * Buscamos bajo diferentes nombres por si acaso, 
     * y forzamos a que si existe se vea en Mayúsculas.
     */
    const rol = localStorage.getItem('usuario_rol') || 
                localStorage.getItem('rol') || 
                localStorage.getItem('tipo_usuario');
    
    // 2. Asignamos valores a las variables de la interfaz
    if (nombre) this.nombreUsuario = nombre;
    if (correo) {
      this.correoUsuario = correo;
      this.correoOriginal = correo;
    }
    
    // Si el rol existe lo asignamos, si no, lo dejamos como 'SISTEMAS' 
    // para que no te aparezca 'USUARIO' erróneamente.
    this.rolUsuario = rol ? rol.toUpperCase() : 'SISTEMAS';
    
    this.actualizarIniciales();
  }

  // ✅ Genera las iniciales para el avatar circular
  actualizarIniciales() {
    if (this.nombreUsuario) {
      const nombres = this.nombreUsuario.trim().split(' ');
      if (nombres.length > 1) {
        this.iniciales = (nombres[0][0] + nombres[1][0]).toUpperCase();
      } else {
        this.iniciales = nombres[0].substring(0, 2).toUpperCase();
      }
    } else {
      this.iniciales = 'CR';
    }
  }

  // ✅ Guarda Nombre y Correo
  guardarInfoPersonal() {
    if (!this.nombreUsuario || !this.correoUsuario) {
      alert('⚠️ Nombre y correo son obligatorios.');
      return;
    }

    this.cargandoInfo = true;
    const payload = {
      correoActual: this.correoOriginal,
      nombre: this.nombreUsuario,
      correo: this.correoUsuario
    };

    this.http.put(`${environment.apiUrl}/actualizar_perfil`, payload).subscribe({
      next: (res: any) => {
        this.cargandoInfo = false;
        if (res.status === 'success') {
           // Actualizamos almacenamiento local para que el Header también cambie
           localStorage.setItem('usuario_nombre', this.nombreUsuario);
           localStorage.setItem('usuario_correo', this.correoUsuario);
           
           this.correoOriginal = this.correoUsuario;
           this.actualizarIniciales();
           alert('✅ Información personal actualizada correctamente.');
        }
      },
      error: (err) => {
        this.cargandoInfo = false;
        console.error(err);
        alert('❌ Error al actualizar la información.');
      }
    });
  }

  // ✅ Actualiza la contraseña
  actualizarPassword() {
    if (!this.passActual || !this.passNueva) {
      alert('⚠️ Debes llenar ambos campos de contraseña.');
      return;
    }

    this.cargandoPass = true;
    const payload = {
      correoUsuario: this.correoOriginal, 
      passActual: this.passActual,
      passNueva: this.passNueva
    };

    this.http.post(`${environment.apiUrl}/actualizar_password`, payload).subscribe({
      next: (res: any) => {
        this.cargandoPass = false;
        this.passActual = ''; 
        this.passNueva = '';
        alert('✅ Contraseña actualizada con éxito.');
      },
      error: (err) => {
        this.cargandoPass = false;
        alert('❌ ' + (err.error?.mensaje || 'La contraseña actual es incorrecta.'));
      }
    });
  }
}