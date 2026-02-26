import { Component, inject } from '@angular/core';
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
}