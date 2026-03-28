import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.html',
  styleUrls: ['./usuarios.css']
})
export class UsuariosComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/usuarios`;
  
  personal: any[] = [];
  rolActual: string = '';
  mostrarModal: boolean = false;
  cargando: boolean = false;
  
  dropdownAbierto: boolean = false;
  dropdownRolAbierto: boolean = false;
  verPassword: boolean = false;

  puestosList = ['Director', 'Control Escolar A', 'Control Escolar B', 'Prefectura', 'Soporte Tecnico'];
  rolesList = ['SISTEMAS', 'ADMIN', 'LECTURA'];

  nuevoUsuario = { nombre: '', correo: '', password: '', rol: 'ADMIN', puesto: 'Control Escolar A' };

  colorRolMap: { [key: string]: string } = {
    'SISTEMAS': 'bg-dark', 'ADMIN': 'bg-blue', 'LECTURA': 'bg-purple'
  };

  private getHeaders() {
    const token = this.auth.obtenerToken();
    return new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' });
  }

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || '';
    this.cargarUsuarios();
  }

  cargarUsuarios() {
    this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() }).subscribe({
      next: (res) => this.personal = res,
      error: (err) => console.error("❌ Error al cargar usuarios:", err)
    });
  }

  // 🔥 VALIDACIÓN DE NOMBRE: Bloquea números y manda alerta
  validarNombre(event: any) {
    const input = event.target as HTMLInputElement;
    const valorOriginal = input.value;
    
    // Si el usuario intentó meter un número
    if (/[0-9]/.test(valorOriginal)) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'warning',
        title: 'Solo se permiten letras en el nombre',
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true
      });
    }

    // Limpiamos el valor para dejar solo letras y espacios
    const valorLimpio = valorOriginal.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ ]/g, '');
    input.value = valorLimpio;
    this.nuevoUsuario.nombre = valorLimpio;
  }

  // 🔥 VALIDACIÓN DE CONTRASEÑA: Ahora incluye Números
  esPasswordValido(): boolean {
    const p = this.nuevoUsuario.password;
    const tieneMayuscula = /[A-Z]/.test(p);
    const tieneMinuscula = /[a-z]/.test(p);
    const tieneNumero = /\d/.test(p); // Verifica si hay al menos un número
    const largoSuficiente = p.length >= 6;

    return largoSuficiente && tieneMayuscula && tieneMinuscula && tieneNumero;
  }

  abrirModal() {
    this.nuevoUsuario = { nombre: '', correo: '', password: '', rol: 'ADMIN', puesto: 'Control Escolar A' };
    this.dropdownAbierto = false;
    this.dropdownRolAbierto = false;
    this.verPassword = false;
    this.mostrarModal = true;
    setTimeout(() => document.getElementById('inputNombre')?.focus(), 100);
  }

  toggleDropdown() { this.dropdownAbierto = !this.dropdownAbierto; this.dropdownRolAbierto = false; }
  toggleDropdownRol() { this.dropdownRolAbierto = !this.dropdownRolAbierto; this.dropdownAbierto = false; }

  seleccionarPuesto(puesto: string) {
    this.nuevoUsuario.puesto = puesto;
    this.dropdownAbierto = false;
    if (puesto === 'Soporte Tecnico') this.nuevoUsuario.rol = 'SISTEMAS';
    else if (puesto === 'Director') this.nuevoUsuario.rol = 'LECTURA';
    else this.nuevoUsuario.rol = 'ADMIN';
  }

  seleccionarRol(rol: string) { this.nuevoUsuario.rol = rol; this.dropdownRolAbierto = false; }

  registrar() {
    if (!this.nuevoUsuario.nombre || !this.nuevoUsuario.correo || !this.esPasswordValido()) {
      Swal.fire('Atención', 'Revisa que el nombre sea válido y la contraseña cumpla los requisitos.', 'info');
      return;
    }
    this.cargando = true;
    this.http.post(this.apiUrl, {
      nombre: this.nuevoUsuario.nombre,
      correo: this.nuevoUsuario.correo,
      contraseña: this.nuevoUsuario.password, 
      rol: this.nuevoUsuario.rol,
      puesto: this.nuevoUsuario.puesto
    }, { headers: this.getHeaders() }).subscribe({
      next: () => {
        Swal.fire('¡Éxito!', 'Usuario registrado.', 'success');
        this.cargarUsuarios(); this.mostrarModal = false; this.cargando = false;
      },
      error: (err) => { this.cargando = false; Swal.fire('Error', 'No se pudo completar el registro.', 'error'); }
    });
  }

  resetearPassword(user: any) {
    Swal.fire({
      title: 'Restablecer acceso',
      input: 'password',
      inputLabel: 'Min. 6 caracteres, Mayús., Minús. y Núm.',
      showCancelButton: true,
      confirmButtonText: 'Actualizar',
      allowOutsideClick: false
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        const p = result.value;
        const valido = p.length >= 6 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
        if (!valido) {
          Swal.fire('Error', 'La clave no cumple con los requisitos de seguridad.', 'error');
          return;
        }
        this.http.put(`${this.apiUrl}/${user.id_usuario}/cambiar-password`, { nueva_password: p }, { headers: this.getHeaders() }).subscribe({
          next: () => Swal.fire('¡Listo!', 'Contraseña actualizada.', 'success'),
          error: () => Swal.fire('Error', 'Ocurrió un problema.', 'error')
        });
      }
    });
  }

  eliminarPersonal(id: number) {
    Swal.fire({
      title: '¿Eliminar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      allowOutsideClick: false
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() }).subscribe({
          next: () => { Swal.fire('Eliminado', 'Usuario borrado.', 'success'); this.cargarUsuarios(); },
          error: () => Swal.fire('Error', 'No se pudo eliminar.', 'error')
        });
      }
    });
  }
}
/* import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule], // Importaciones vitales
  templateUrl: './usuarios.html',
  styleUrls: ['./usuarios.css']
})
export class UsuariosComponent {
  
  // Inyectamos HttpClient para poder hablar con Flask
  private http = inject(HttpClient);
  
  // Datos del formulario
  nuevoUsuario = {
    nombre: '',
    correo: '',
    password: '',
    rol: 'ADMIN', // Por defecto creamos Admins aquí
    puesto: ''    // El nuevo campo
  };

  // Variables para feedback visual
  mensaje: string = '';
  error: string = '';
  cargando: boolean = false;

  registrar() {
    // Limpiamos mensajes previos
    this.mensaje = '';
    this.error = '';
    this.cargando = true;

    // Enviamos los datos a Flask
    this.http.post('http://localhost:5000/usuarios', this.nuevoUsuario)
      .subscribe({
        next: (res: any) => {
          this.mensaje = `¡Éxito! Usuario ${res.usuario} registrado.`;
          this.cargando = false;
          
          // Limpiamos el formulario
          this.limpiarFormulario();
        },
        error: (err) => {
          console.error(err);
          // Mostramos el error que venga de Flask o uno genérico
          this.error = err.error.error || 'Ocurrió un error al registrar.';
          this.cargando = false;
        }
      });
  }

  limpiarFormulario() {
    this.nuevoUsuario = {
      nombre: '',
      correo: '',
      password: '',
      rol: 'ADMIN',
      puesto: ''
    };
  }
} */