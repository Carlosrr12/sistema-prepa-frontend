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

  // 🔥 VARIABLES PARA EDICIÓN
  modoEdicion: boolean = false;
  idUsuarioEdicion: number | null = null;

  // 🔥 VARIABLE PARA EL MENÚ DE 3 PUNTITOS
  menuAbiertoId: number | null = null;

  puestosList = ['Director', 'Control Escolar A', 'Control Escolar B', 'Prefectura', 'Soporte Tecnico'];
  rolesList = ['SISTEMAS', 'ADMIN', 'LECTURA'];

  nuevoUsuario = { nombre: '', correo: '', password: '', rol: 'ADMIN', puesto: 'Control Escolar A' };

  colorRolMap: { [key: string]: string } = {
    'SISTEMAS': 'bg-dark', 'ADMIN': 'bg-blue', 'LECTURA': 'bg-purple'
  };
  passInput: any;

  private getHeaders() {
    const token = this.auth.obtenerToken();
    return new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' });
  }

  private getSwalConfig() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.body.getAttribute('data-theme') === 'dark';
    return {
      background: isDark ? '#1e293b' : '#ffffff',
      color: isDark ? '#e2e8f0' : '#475569',
    };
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

  validarNombre(event: any) {
    const input = event.target as HTMLInputElement;
    const valorOriginal = input.value;
    
    if (/[0-9]/.test(valorOriginal)) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'warning',
        title: 'Solo se permiten letras en el nombre',
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true,
        ...this.getSwalConfig()
      });
    }

    const valorLimpio = valorOriginal.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ ]/g, '');
    input.value = valorLimpio;
    this.nuevoUsuario.nombre = valorLimpio;
  }

  esPasswordValido(): boolean {
    const p = this.nuevoUsuario.password;
    const tieneMayuscula = /[A-Z]/.test(p);
    const tieneMinuscula = /[a-z]/.test(p);
    const tieneNumero = /\d/.test(p); 
    const largoSuficiente = p.length >= 6;

    return largoSuficiente && tieneMayuscula && tieneMinuscula && tieneNumero;
  }

  abrirModal() {
    this.modoEdicion = false;
    this.idUsuarioEdicion = null;
    this.nuevoUsuario = { nombre: '', correo: '', password: '', rol: 'ADMIN', puesto: 'Control Escolar A' };
    this.dropdownAbierto = false;
    this.dropdownRolAbierto = false;
    this.verPassword = false;
    this.mostrarModal = true;
    setTimeout(() => document.getElementById('inputNombre')?.focus(), 100);
  }

  editarUsuario(user: any) {
    this.modoEdicion = true;
    this.idUsuarioEdicion = user.id_usuario;
    this.nuevoUsuario = { 
      nombre: user.nombre, 
      correo: user.correo, 
      password: '', 
      rol: user.rol, 
      puesto: user.puesto 
    };
    this.dropdownAbierto = false;
    this.dropdownRolAbierto = false;
    this.mostrarModal = true;
  }

  toggleDropdown() { this.dropdownAbierto = !this.dropdownAbierto; this.dropdownRolAbierto = false; }
  toggleDropdownRol() { this.dropdownRolAbierto = !this.dropdownRolAbierto; this.dropdownAbierto = false; }

  toggleMenu(id: number, event: Event) {
    event.stopPropagation();
    if (this.menuAbiertoId === id) {
      this.menuAbiertoId = null;
    } else {
      this.menuAbiertoId = id;
    }
  }

  seleccionarPuesto(puesto: string) {
    this.nuevoUsuario.puesto = puesto;
    this.dropdownAbierto = false;
    if (puesto === 'Soporte Tecnico') this.nuevoUsuario.rol = 'SISTEMAS';
    else if (puesto === 'Director') this.nuevoUsuario.rol = 'LECTURA';
    else this.nuevoUsuario.rol = 'ADMIN';
  }

  seleccionarRol(rol: string) { this.nuevoUsuario.rol = rol; this.dropdownRolAbierto = false; }

  guardarUsuario() {
    if (!this.nuevoUsuario.nombre || this.nuevoUsuario.nombre.trim() === '') {
      Swal.fire({ title: 'Falta el Nombre', text: 'Por favor, ingresa el nombre.', icon: 'info', confirmButtonColor: '#2563eb', ...this.getSwalConfig() });
      return;
    }

    if (!this.nuevoUsuario.correo || this.nuevoUsuario.correo.trim() === '') {
      Swal.fire({ title: 'Falta el Correo', text: 'Por favor, ingresa el correo.', icon: 'info', confirmButtonColor: '#2563eb', ...this.getSwalConfig() });
      return;
    }

    if (!this.modoEdicion && !this.esPasswordValido()) {
      Swal.fire({ title: 'Contraseña Inválida', text: 'Min. 6 caracteres, mayúscula, minúscula y número.', icon: 'warning', confirmButtonColor: '#2563eb', ...this.getSwalConfig() });
      return;
    }

    this.cargando = true;

    if (this.modoEdicion) {
      this.http.put(`${this.apiUrl}/${this.idUsuarioEdicion}`, {
        nombre: this.nuevoUsuario.nombre,
        correo: this.nuevoUsuario.correo,
        rol: this.nuevoUsuario.rol,
        puesto: this.nuevoUsuario.puesto
      }, { headers: this.getHeaders() }).subscribe({
        next: () => {
          Swal.fire({ title: 'Actualizado', text: 'Información guardada.', icon: 'success', confirmButtonColor: '#22c55e', ...this.getSwalConfig() });
          this.cargarUsuarios(); this.mostrarModal = false; this.cargando = false;
        },
        error: () => { this.cargando = false; Swal.fire({ title: 'Error', text: 'No se pudo actualizar.', icon: 'error', confirmButtonColor: '#ef4444', ...this.getSwalConfig() }); }
      });
    } else {
      this.http.post(this.apiUrl, {
        nombre: this.nuevoUsuario.nombre,
        correo: this.nuevoUsuario.correo,
        contraseña: this.nuevoUsuario.password, 
        rol: this.nuevoUsuario.rol,
        puesto: this.nuevoUsuario.puesto
      }, { headers: this.getHeaders() }).subscribe({
        next: () => {
          Swal.fire({ title: '¡Éxito!', text: 'Usuario registrado.', icon: 'success', confirmButtonColor: '#22c55e', ...this.getSwalConfig() });
          this.cargarUsuarios(); this.mostrarModal = false; this.cargando = false;
        },
        error: () => { this.cargando = false; Swal.fire({ title: 'Error', text: 'No se pudo registrar.', icon: 'error', confirmButtonColor: '#ef4444', ...this.getSwalConfig() }); }
      });
    }
  }

  // 🔥 CAMBIAR ESTADO (ACTIVO/BAJA) CORREGIDO 🔥
  cambiarEstado(user: any) {
    const nuevoEstado = (user.estado === 'BAJA') ? 'ACTIVO' : 'BAJA';
    const msj = nuevoEstado === 'BAJA' ? '¿Dar de baja a este usuario?' : '¿Reactivar a este usuario?';

    Swal.fire({
      title: msj,
      text: nuevoEstado === 'BAJA' ? 'No podrá iniciar sesión en el sistema.' : 'Podrá volver a iniciar sesión.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, continuar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3b82f6',
      cancelButtonColor: '#64748b',
      ...this.getSwalConfig()
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/${user.id_usuario}/estado`, { estado: nuevoEstado }, { headers: this.getHeaders() }).subscribe({
          next: () => {
            // 🔥 AQUÍ ESTÁ EL ARREGLO: Solo cambiamos el estado visualmente
            user.estado = nuevoEstado;
            
            Swal.fire({ title: 'Actualizado', text: `El usuario ahora está en ${nuevoEstado}.`, icon: 'success', confirmButtonColor: '#22c55e', ...this.getSwalConfig() });
            
            // 🚫 Eliminamos el 'this.cargarUsuarios()' de aquí para evitar que traiga los datos viejos antes de que la BD termine de guardar.
          },
          error: () => Swal.fire({ title: 'Error', text: 'No se pudo cambiar el estado.', icon: 'error', confirmButtonColor: '#ef4444', ...this.getSwalConfig() })
        });
      }
    });
  }

  resetearPassword(user: any) {
    Swal.fire({
      title: 'Restablecer acceso',
      input: 'password',
      inputLabel: 'Min. 6 caracteres, Mayús., Minús. y Núm.',
      showCancelButton: true,
      confirmButtonText: 'Actualizar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d97706',
      cancelButtonColor: '#64748b',
      allowOutsideClick: false,
      ...this.getSwalConfig()
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        const p = result.value;
        const valido = p.length >= 6 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
        if (!valido) {
          Swal.fire({ title: 'Error', text: 'La clave no cumple con los requisitos.', icon: 'error', confirmButtonColor: '#ef4444', ...this.getSwalConfig() });
          return;
        }
        this.http.put(`${this.apiUrl}/${user.id_usuario}/cambiar-password`, { nueva_password: p }, { headers: this.getHeaders() }).subscribe({
          next: () => Swal.fire({ title: '¡Listo!', text: 'Contraseña actualizada.', icon: 'success', confirmButtonColor: '#22c55e', ...this.getSwalConfig() }),
          error: () => Swal.fire({ title: 'Error', text: 'Ocurrió un problema.', icon: 'error', confirmButtonColor: '#ef4444', ...this.getSwalConfig() })
        });
      }
    });
  }

  eliminarPersonal(id: number) {
    Swal.fire({
      title: '¿Eliminar físicamente?',
      text: 'Bórralo solo si fue un error de registro. Se prefiere usar "Dar de Baja".',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar de la BD',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      allowOutsideClick: false,
      ...this.getSwalConfig()
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() }).subscribe({
          next: () => { 
            Swal.fire({ title: 'Eliminado', text: 'Usuario borrado.', icon: 'success', confirmButtonColor: '#22c55e', ...this.getSwalConfig() }); 
            this.cargarUsuarios(); 
          },
          error: () => Swal.fire({ title: 'Error', text: 'No se pudo eliminar.', icon: 'error', confirmButtonColor: '#ef4444', ...this.getSwalConfig() })
        });
      }
    });
  }
}