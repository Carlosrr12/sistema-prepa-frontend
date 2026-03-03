import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';

export interface Alumno {
  matricula: string;
  nombre: string;
  apellido: string;
  id_generacion: number | null;
  id_grupo: number | null;
  semestre_actual: number; 
  estatus: 'ACTIVO' | 'BAJA' | 'EGRESADO';
}

@Component({
  selector: 'app-alumnos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './alumno.html',
  styleUrls: ['./alumno.css']
})
export class AlumnoComponent implements OnInit {
  
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5000/alumnos';

  listaGeneraciones: any[] = [];
  listaGrupos: any[] = []; 
  alumnos: any[] = []; 

  // ✅ FILTROS: Generación empieza en 0 (Ninguna seleccionada)
  filtroGeneracion: number = 0; 
  semestres = [1, 2, 3, 4, 5, 6];
  semestreActivo: number = 1; 
  textoBusqueda: string = ''; 

  mostrarModal: boolean = false;
  cargando: boolean = false;
  mensajeAlerta: string = '';

  nuevoAlumno: Alumno = {
    matricula: '', nombre: '', apellido: '',
    id_generacion: null, id_grupo: null,
    semestre_actual: 1, estatus: 'ACTIVO'   
  };

  ngOnInit() {
    this.cargarGeneraciones();
    this.cargarGrupos();
    this.cargarAlumnos(); 
  }

  mostrarAlerta(mensaje: string) {
    this.mensajeAlerta = mensaje;
    setTimeout(() => this.mensajeAlerta = '', 4000);
  }

  cambiarSemestre(semestre: number) {
    this.semestreActivo = semestre;
  }

  // ✅ FILTRADO: Solo funciona si hay una generación elegida
  get alumnosFiltrados() {
    if (this.filtroGeneracion === 0) return [];

    return this.alumnos.filter(a => {
      const coincideGen = a.id_generacion == this.filtroGeneracion;
      const enSemestre = a.semestre_actual === this.semestreActivo;
      const busqueda = this.textoBusqueda.toLowerCase();
      const coincideBusqueda = !this.textoBusqueda || 
                               a.matricula.toLowerCase().includes(busqueda) ||
                               a.nombre.toLowerCase().includes(busqueda);

      return coincideGen && enSemestre && coincideBusqueda;
    });
  }

  cargarAlumnos() {
    this.cargando = true;
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (res) => { this.alumnos = res; this.cargando = false; },
      error: (err) => { console.error('Error:', err); this.cargando = false; }
    });
  }

  cargarGeneraciones() {
    this.http.get<any[]>('http://localhost:5000/generaciones').subscribe({
      next: (res) => this.listaGeneraciones = res.filter(g => g.estado === 'ACTIVA'),
      error: (err) => console.error('Error:', err)
    });
  }

  cargarGrupos() {
    this.http.get<any[]>('http://localhost:5000/grupos').subscribe({
      next: (res) => this.listaGrupos = res,
      error: (err) => console.error('Error:', err)
    });
  }

  abrirModalNuevo() {
    this.limpiarFormulario();
    if (this.filtroGeneracion !== 0) this.nuevoAlumno.id_generacion = this.filtroGeneracion;
    this.mostrarModal = true;
  }

  cerrarModal() { this.mostrarModal = false; this.mensajeAlerta = ''; }

  registrarAlumno() {
    if (!this.nuevoAlumno.id_generacion || !this.nuevoAlumno.id_grupo || !this.nuevoAlumno.matricula) {
      this.mostrarAlerta("⚠️ Campos incompletos.");
      return;
    }
    this.http.post(this.apiUrl, this.nuevoAlumno).subscribe({
      next: () => { this.cargarAlumnos(); this.cerrarModal(); },
      error: (err) => this.mostrarAlerta(err.error?.error || 'Error al inscribir.')
    });
  }

  limpiarFormulario() {
    this.nuevoAlumno = {
      matricula: '', nombre: '', apellido: '',
      id_generacion: null, id_grupo: null,
      semestre_actual: 1, estatus: 'ACTIVO'
    };
  }
}








/* import { Component, OnInit, inject } from '@angular/core';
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
} */