import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-alumno-registro',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './alumno.html', // Asegúrate de que el nombre coincida
  styleUrls: ['./alumno.css']
})
export class AlumnoComponent implements OnInit {
  
  private http = inject(HttpClient);

  // Lista para el menú desplegable
  listaGeneraciones: any[] = [];

  // Datos del alumno a registrar
  nuevoAlumno = {
    matricula: '',
    nombre: '',
    apellido: '',
    id_generacion: null, // Aquí se guardará la selección del usuario
    id_grupo: null      // Opcional por ahora
  };

  // Estados de carga y mensajes
  cargando: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  ngOnInit() {
    // Al iniciar la pantalla, cargamos las generaciones disponibles
    this.cargarGeneraciones();
  }

  cargarGeneraciones() {
    this.http.get('http://localhost:5000/generaciones')
      .subscribe({
        next: (res: any) => {
          this.listaGeneraciones = res;
        },
        error: (err) => {
          console.error('Error cargando generaciones', err);
          this.mensajeError = 'No se pudieron cargar las generaciones.';
        }
      });
  }

  registrarAlumno() {
    this.cargando = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    // Enviamos los datos al endpoint "Todo en Uno" que creamos
    this.http.post('http://localhost:5000/alumnos', this.nuevoAlumno)
      .subscribe({
        next: (res: any) => {
          this.cargando = false;
          // Mostramos el mensaje con las credenciales generadas
          this.mensajeExito = `¡Alumno inscrito! Usuario y Contraseña: ${res.usuario}`;
          this.limpiarFormulario();
        },
        error: (err) => {
          this.cargando = false;
          console.error(err);
          this.mensajeError = err.error.error || 'Ocurrió un error al inscribir.';
        }
      });
  }

  limpiarFormulario() {
    this.nuevoAlumno = {
      matricula: '',
      nombre: '',
      apellido: '',
      id_generacion: null,
      id_grupo: null
    };
  }
}