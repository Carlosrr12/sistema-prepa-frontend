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

    // 🔥 LÓGICA DINÁMICA: Si es ALUMNO, cambiamos el puesto automáticamente
    if (this.rolUsuario === 'ALUMNO') {
      this.puestoUsuario = 'Alumno';
    } else {
      this.puestoUsuario = 'Administrativo';
    }
    
    this.actualizarIniciales();
  }

  // ✅ Genera las iniciales para el avatar circular (A prueba de errores y espacios dobles)
  actualizarIniciales() {
    if (this.nombreUsuario) {
      // 🔥 EL TRUCO ESTÁ AQUÍ: filter(Boolean) elimina todos los espacios en blanco "fantasmas"
      const nombres = this.nombreUsuario.trim().split(' ').filter(Boolean);
      
      if (nombres.length > 1) {
        // Tomamos la primera letra del primer nombre y la primera del segundo
        const letra1 = nombres[0][0] || '';
        const letra2 = nombres[1][0] || '';
        this.iniciales = (letra1 + letra2).toUpperCase();
      } else if (nombres.length === 1 && nombres[0]) {
        // Si solo tiene un nombre, tomamos las dos primeras letras de ese nombre
        this.iniciales = nombres[0].substring(0, 2).toUpperCase();
      } else {
        this.iniciales = 'U'; // Por si acaso todo falla
      }
    } else {
      this.iniciales = 'U'; // Inicial por defecto (Usuario)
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
           this.actualizarIniciales(); // Recalcula las iniciales si el usuario cambió su nombre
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