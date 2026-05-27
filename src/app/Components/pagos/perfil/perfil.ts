import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service'; // 🔥 IMPORTACIÓN AÑADIDA

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './perfil.html',
  styleUrls: ['./perfil.css']
})
export class PerfilComponent implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService); // 🔥 INYECCIÓN AÑADIDA

  // Variables de Usuario
  nombreUsuario: string = ''; 
  correoUsuario: string = '';
  correoOriginal: string = ''; 
  puestoUsuario: string = 'Administrativo';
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
    // Recuperamos los datos del almacenamiento local (ahora sí llegarán llenos)
    const nombre = localStorage.getItem('usuario_nombre');
    const correo = localStorage.getItem('usuario_correo');
    
    const rol = localStorage.getItem('usuario_rol') || 
                localStorage.getItem('rol') || 
                localStorage.getItem('tipo_usuario');
    
    if (nombre) this.nombreUsuario = nombre;
    if (correo) {
      this.correoUsuario = correo;
      this.correoOriginal = correo;
    }
    
    this.rolUsuario = rol ? rol.toUpperCase() : 'SISTEMAS';

    if (this.rolUsuario === 'ALUMNO') {
      this.puestoUsuario = 'Alumno';
    } else {
      this.puestoUsuario = 'Administrativo';
    }
    
    this.actualizarIniciales();
  }

  actualizarIniciales() {
    if (this.nombreUsuario) {
      const nombres = this.nombreUsuario.trim().split(' ').filter(Boolean);
      
      if (nombres.length > 1) {
        const letra1 = nombres[0][0] || '';
        const letra2 = nombres[1][0] || '';
        this.iniciales = (letra1 + letra2).toUpperCase();
      } else if (nombres.length === 1 && nombres[0]) {
        this.iniciales = nombres[0].substring(0, 2).toUpperCase();
      } else {
        this.iniciales = 'U'; 
      }
    } else {
      this.iniciales = 'U'; 
    }
  }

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
           
           // 🔥 MAGIA AQUÍ: Actualizamos globalmente el nombre (Header se entera instantáneamente)
           this.authService.actualizarNombreGlobal(this.nombreUsuario);
           
           // El correo sí lo guardamos de forma tradicional porque no se muestra en el Header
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