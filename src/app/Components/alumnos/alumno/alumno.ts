import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';

export interface Alumno {
  id_alumno?: number;
  matricula: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento?: string; 
  id_generacion: number | null;
  id_grupo: number | null;
  semestre_actual: number; 
  estatus: 'ACTIVO' | 'BAJA' | 'SUSPENDIDO' | 'EGRESADO';
  nombre_gen?: string;
  nombre_grupo?: string;
  seleccionado?: boolean;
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
  private apiUrl = `${environment.apiUrl}/alumnos`;

  listaGeneraciones: any[] = [];
  listaGrupos: any[] = []; 
  alumnos: Alumno[] = []; 

  // 🔥 FILTROS PRINCIPALES 🔥
  filtroGeneracion: any = 0; 
  filtroGrupo: any = 0; // Para filtrar por A, B, etc. en la tabla
  
  semestreActivo: number = 1; 
  semestreDestino: number = 2; 
  textoBusqueda: string = ''; 

  mostrarModal: boolean = false;
  mostrarModalEditar: boolean = false; 
  mostrarModalEliminar: boolean = false; 
  mostrarModalPromover: boolean = false; 
  matriculaAEliminar: string = '';

  cargando: boolean = false;
  mensajeAlerta: string = '';
  tipoAlerta: 'error' | 'success' = 'error';

  alertaMatricula: boolean = false;
  alertaNombre: boolean = false;
  alertaApellido: boolean = false;

  nuevoAlumno: Alumno = {
    matricula: '', nombre: '', apellido: '', fecha_nacimiento: '',
    id_generacion: null, id_grupo: null,
    semestre_actual: 1, estatus: 'ACTIVO'   
  };

  alumnoAEditar: Alumno | any = null;

  ngOnInit() {
    this.cargarGeneraciones();
    this.cargarGrupos();
    this.cargarAlumnos(); 
  }

  alCambiarGeneracion() {
    this.filtroGrupo = 0; // Resetear grupo al cambiar de ciclo
    this.textoBusqueda = '';
    this.semestreActivo = 1;
    this.desmarcarTodos();
  }

  // ==========================================
  // 🛡️ VALIDACIONES DE TECLADO Y FORMATO
  // ==========================================
  
  validarNumeros(event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey || event.key.length > 1) return;
    if (!/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      this.alertaMatricula = true; setTimeout(() => this.alertaMatricula = false, 2500);
    }
  }

  validarLetras(event: KeyboardEvent, campo: 'nombre' | 'apellido') {
    if (event.ctrlKey || event.altKey || event.metaKey || event.key.length > 1) return;
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]$/.test(event.key)) {
      event.preventDefault();
      if (campo === 'nombre') { this.alertaNombre = true; setTimeout(() => this.alertaNombre = false, 2500); }
      if (campo === 'apellido') { this.alertaApellido = true; setTimeout(() => this.alertaApellido = false, 2500); }
    }
  }

  formatearLetras(texto: string): string {
    if (!texto) return '';
    let limpio = texto.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
    return limpio.toLowerCase().replace(/(?:^|\s)\S/g, function(a) { return a.toUpperCase(); });
  }

  formatearNumeros(texto: string): string {
    if (!texto) return '';
    return texto.replace(/[^0-9]/g, '');
  }

  // ==========================================
  // 🔥 LÓGICA DE FILTRADO DE GRUPOS 🔥
  // ==========================================

  // Para el selector de la barra principal
  get gruposFiltroMain() {
    if (this.filtroGeneracion == 0) return [];
    return this.listaGrupos.filter(g => g.id_generacion == this.filtroGeneracion);
  }

  // Para el modal de nueva inscripción
  get gruposFiltradosModal() {
    if (!this.nuevoAlumno.id_generacion) return [];
    return this.listaGrupos.filter(g => g.id_generacion == this.nuevoAlumno.id_generacion);
  }

  // Para el modal de edición
  get gruposEdicionFiltrados() {
    if (!this.alumnoAEditar?.id_generacion) return [];
    return this.listaGrupos.filter(g => g.id_generacion == this.alumnoAEditar.id_generacion);
  }

  // ==========================================
  // 📋 FILTRADO Y ORDENAMIENTO DE LA TABLA
  // ==========================================

  get semestresVisibles(): number[] {
    if (this.filtroGeneracion == 0) return [];
    const alumnosDeEstaGen = this.alumnos.filter(a => a.id_generacion == this.filtroGeneracion);
    if (alumnosDeEstaGen.length === 0) return [1]; 
    const maxSemestre = Math.max(...alumnosDeEstaGen.map(a => a.semestre_actual));
    return Array.from({ length: maxSemestre }, (_, i) => i + 1);
  }

  get alumnosFiltrados() {
    if (this.filtroGeneracion == 0) return [];
    const busqueda = this.textoBusqueda.toLowerCase().trim();

    // 1. Filtrar
    const filtrados = this.alumnos.filter(a => {
      const coincideGen = a.id_generacion == this.filtroGeneracion;
      const coincideGrupo = this.filtroGrupo == 0 || a.id_grupo == this.filtroGrupo;

      if (busqueda) {
        const nombreCompleto = `${a.nombre} ${a.apellido}`.toLowerCase();
        const apellidoPrimero = `${a.apellido} ${a.nombre}`.toLowerCase();
        return coincideGen && coincideGrupo && (
          a.matricula.toLowerCase().includes(busqueda) || 
          nombreCompleto.includes(busqueda) || 
          apellidoPrimero.includes(busqueda)
        );
      } 
      return coincideGen && coincideGrupo && a.semestre_actual === this.semestreActivo;
    });

    // 2. 🔥 ORDENAR ALFABÉTICAMENTE POR APELLIDO 🔥
    return filtrados.sort((a, b) => {
      const fullA = `${a.apellido} ${a.nombre}`.toLowerCase();
      const fullB = `${b.apellido} ${b.nombre}`.toLowerCase();
      return fullA.localeCompare(fullB);
    });
  }

  get hayAlumnosSeleccionados(): boolean { return this.alumnosFiltrados.some(a => a.seleccionado); }
  get totalSeleccionados() { return this.alumnosFiltrados.filter(a => a.seleccionado).length; }

  // ==========================================
  // MÉTODOS DE ACCIÓN
  // ==========================================

  cambiarSemestre(semestre: number) { this.semestreActivo = semestre; this.desmarcarTodos(); this.semestreDestino = semestre < 6 ? semestre + 1 : 7; }
  seleccionarTodos(event: any) { this.alumnosFiltrados.forEach(a => a.seleccionado = event.target.checked); }
  desmarcarTodos() { this.alumnos.forEach(a => a.seleccionado = false); }

  mostrarAlerta(mensaje: string, tipo: 'error' | 'success' = 'error', duracion: number = 5000) {
    this.mensajeAlerta = mensaje; this.tipoAlerta = tipo; 
    setTimeout(() => this.mensajeAlerta = '', duracion);
  }

  cargarAlumnos() { this.http.get<Alumno[]>(this.apiUrl).subscribe(res => this.alumnos = res); }
  cargarGeneraciones() { this.http.get<any[]>(`${environment.apiUrl}/generaciones`).subscribe(res => { this.listaGeneraciones = res.filter(g => g.estado === 'ACTIVA'); }); }
  cargarGrupos() { this.http.get<any[]>(`${environment.apiUrl}/grupos`).subscribe(res => this.listaGrupos = res); }

  registrarAlumno() {
    if (!this.nuevoAlumno.id_generacion || !this.nuevoAlumno.id_grupo || !this.nuevoAlumno.matricula || !this.nuevoAlumno.fecha_nacimiento) {
      this.mostrarAlerta("⚠️ Completa los campos obligatorios.", "error"); return;
    }
    this.cargando = true;
    const payload = { ...this.nuevoAlumno, id_generacion: Number(this.nuevoAlumno.id_generacion), id_grupo: Number(this.nuevoAlumno.id_grupo) };
    this.http.post(this.apiUrl, payload).subscribe({
      next: (res: any) => { 
        this.cargarAlumnos(); 
        const msg = res.password_generada ? `Inscrito con éxito. Contraseña: ${res.password_generada}` : "Alumno inscrito";
        this.mostrarAlerta(msg, "success", 10000); 
        setTimeout(() => this.cerrarModal(), 1500); 
        this.cargando = false;
      },
      error: (err) => { this.mostrarAlerta(err.error?.error || 'Error al inscribir.', "error"); this.cargando = false; }
    });
  }

  actualizarTrayectoria() {
    this.cargando = true;
    const payloadEdicion = { ...this.alumnoAEditar, id_grupo: this.alumnoAEditar.id_grupo ? Number(this.alumnoAEditar.id_grupo) : null };
    this.http.put(`${this.apiUrl}/${this.alumnoAEditar.matricula}`, payloadEdicion).subscribe({
      next: () => {
        this.cargarAlumnos(); this.mostrarAlerta("Trayectoria actualizada", "success");
        setTimeout(() => this.cerrarModalEditar(), 1000); this.cargando = false;
      },
      error: (err) => { this.mostrarAlerta(err.error?.error || "Error al actualizar", "error"); this.cargando = false; }
    });
  }

  abrirModalEliminar(matricula: string) { this.matriculaAEliminar = matricula; this.mostrarModalEliminar = true; }
  cerrarModalEliminar() { this.mostrarModalEliminar = false; this.matriculaAEliminar = ''; }

  confirmarEliminacion() {
    this.cargando = true;
    this.http.delete(`${this.apiUrl}/${this.matriculaAEliminar}`).subscribe({
      next: () => { this.cargarAlumnos(); this.mostrarAlerta("Alumno eliminado", "success"); this.cerrarModalEliminar(); this.cargando = false; },
      error: (err) => { this.mostrarAlerta(err.error?.error || "Error al eliminar", "error"); this.cargando = false; }
    });
  }

  abrirModalPromover() { this.mostrarModalPromover = true; }
  cerrarModalPromover() { this.mostrarModalPromover = false; }

  confirmarPromocion() {
    const ids = this.alumnosFiltrados.filter((a: Alumno) => a.seleccionado).map((a: Alumno) => a.id_alumno);
    this.cargando = true;
    this.http.post(`${this.apiUrl}/promocion-selectiva`, { ids_alumnos: ids, semestre_destino: this.semestreDestino }).subscribe({
      next: (res: any) => { this.cargarAlumnos(); this.mostrarAlerta(res.message, "success"); this.desmarcarTodos(); this.cerrarModalPromover(); this.cargando = false; },
      error: () => { this.mostrarAlerta("Error en la promoción", "error"); this.cargando = false; }
    });
  }

  abrirModalNuevo() { this.limpiarFormulario(); if (this.filtroGeneracion != 0) this.nuevoAlumno.id_generacion = this.filtroGeneracion; this.mostrarModal = true; }
  cerrarModal() { this.mostrarModal = false; }
  abrirModalEditar(alumno: Alumno) { this.alumnoAEditar = { ...alumno }; this.mostrarModalEditar = true; }
  cerrarModalEditar() { this.mostrarModalEditar = false; this.alumnoAEditar = null; }
  limpiarFormulario() { this.nuevoAlumno = { matricula: '', nombre: '', apellido: '', fecha_nacimiento: '', id_generacion: null, id_grupo: null, semestre_actual: 1, estatus: 'ACTIVO' }; }
}
/* import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';

export interface Alumno {
  id_alumno?: number;
  matricula: string;
  nombre: string;
  apellido: string;
  id_generacion: number | null;
  id_grupo: number | null;
  semestre_actual: number; 
  estatus: 'ACTIVO' | 'BAJA' | 'SUSPENDIDO' | 'EGRESADO';
  nombre_gen?: string;
  nombre_grupo?: string; // ✅ CORRECCIÓN: ahora coincide con lo que manda Flask
  seleccionado?: boolean;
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
  private apiUrl = 'pro';

  listaGeneraciones: any[] = [];
  listaGrupos: any[] = []; 
  alumnos: Alumno[] = []; 

  filtroGeneracion: number = 0; 
  semestreActivo: number = 1; 
  semestreDestino: number = 2; 
  textoBusqueda: string = ''; 

  mostrarModal: boolean = false;
  mostrarModalEditar: boolean = false; 
  cargando: boolean = false;
  mensajeAlerta: string = '';
  tipoAlerta: 'error' | 'success' = 'error';

  nuevoAlumno: Alumno = {
    matricula: '', nombre: '', apellido: '',
    id_generacion: null, id_grupo: null,
    semestre_actual: 1, estatus: 'ACTIVO'   
  };

  alumnoAEditar: Alumno | any = null;

  ngOnInit() {
    this.cargarGeneraciones();
    this.cargarGrupos();
    this.cargarAlumnos(); 
  }

  get semestresVisibles(): number[] {
    if (this.filtroGeneracion === 0) return [];
    const alumnosDeEstaGen = this.alumnos.filter(a => a.id_generacion == this.filtroGeneracion);
    if (alumnosDeEstaGen.length === 0) return [1]; 
    const maxSemestre = Math.max(...alumnosDeEstaGen.map(a => a.semestre_actual));
    return Array.from({ length: maxSemestre }, (_, i) => i + 1);
  }

  get alumnosFiltrados() {
    if (this.filtroGeneracion === 0) return [];
    return this.alumnos.filter(a => {
      const coincideGen = a.id_generacion == this.filtroGeneracion;
      const enSemestre = a.semestre_actual === this.semestreActivo;
      const busqueda = this.textoBusqueda.toLowerCase();
      return coincideGen && enSemestre && 
             (!this.textoBusqueda || a.matricula.toLowerCase().includes(busqueda) || a.nombre.toLowerCase().includes(busqueda));
    });
  }

  get hayAlumnosSeleccionados(): boolean {
    return this.alumnosFiltrados.some(a => a.seleccionado);
  }

  get totalSeleccionados() {
    return this.alumnosFiltrados.filter(a => a.seleccionado).length;
  }

  cambiarSemestre(semestre: number) {
    this.semestreActivo = semestre;
    this.desmarcarTodos();
    this.semestreDestino = semestre < 6 ? semestre + 1 : 7;
  }

  seleccionarTodos(event: any) { this.alumnosFiltrados.forEach(a => a.seleccionado = event.target.checked); }
  desmarcarTodos() { this.alumnos.forEach(a => a.seleccionado = false); }

  cargarAlumnos() { this.http.get<Alumno[]>(this.apiUrl).subscribe(res => this.alumnos = res); }
  cargarGeneraciones() { this.http.get<any[]>('http://localhost:5000/generaciones').subscribe(res => this.listaGeneraciones = res.filter(g => g.estado === 'ACTIVA')); }
  cargarGrupos() { this.http.get<any[]>('http://localhost:5000/grupos').subscribe(res => this.listaGrupos = res); }

  mostrarAlerta(mensaje: string, tipo: 'error' | 'success' = 'error') {
    this.mensajeAlerta = mensaje; this.tipoAlerta = tipo; setTimeout(() => this.mensajeAlerta = '', 5000);
  }

  abrirModalNuevo() {
    this.limpiarFormulario();
    if (this.filtroGeneracion !== 0) this.nuevoAlumno.id_generacion = this.filtroGeneracion;
    this.mostrarModal = true;
  }
  cerrarModal() { this.mostrarModal = false; }

  // ✅ CORRECCIÓN: Forzar IDs a números antes de mandarlos a Flask
  registrarAlumno() {
    if (!this.nuevoAlumno.id_generacion || !this.nuevoAlumno.id_grupo || !this.nuevoAlumno.matricula) {
      this.mostrarAlerta("⚠️ Completa los campos obligatorios.", "error"); return;
    }
    this.cargando = true;

    const payload = {
      ...this.nuevoAlumno,
      id_generacion: Number(this.nuevoAlumno.id_generacion),
      id_grupo: Number(this.nuevoAlumno.id_grupo)
    };

    this.http.post(this.apiUrl, payload).subscribe({
      next: () => { 
        this.cargarAlumnos(); this.mostrarAlerta("Alumno inscrito correctamente", "success");
        setTimeout(() => this.cerrarModal(), 1500); this.cargando = false;
      },
      error: (err) => { this.mostrarAlerta(err.error?.error || 'Error al inscribir.', "error"); this.cargando = false; }
    });
  }

  abrirModalEditar(alumno: Alumno) { this.alumnoAEditar = { ...alumno }; this.mostrarModalEditar = true; }
  cerrarModalEditar() { this.mostrarModalEditar = false; this.alumnoAEditar = null; }

  actualizarTrayectoria() {
    this.cargando = true;
    
    // Forzamos también el id_grupo en la edición a número
    const payloadEdicion = {
      ...this.alumnoAEditar,
      id_grupo: this.alumnoAEditar.id_grupo ? Number(this.alumnoAEditar.id_grupo) : null
    };

    this.http.put(`${this.apiUrl}/${this.alumnoAEditar.matricula}`, payloadEdicion).subscribe({
      next: () => {
        this.cargarAlumnos(); this.mostrarAlerta("Trayectoria actualizada", "success");
        setTimeout(() => this.cerrarModalEditar(), 1000); this.cargando = false;
      },
      error: (err) => { this.mostrarAlerta(err.error?.error || "Error al actualizar", "error"); this.cargando = false; }
    });
  }

  eliminarAlumno(matricula: string) {
    const confirmacion = confirm(`🚨 ¿Estás seguro de eliminar definitivamente al alumno ${matricula}? \nSe borrará su cuenta y todo su historial de pagos. Esta acción no se puede deshacer.`);
    
    if (confirmacion) {
      this.cargando = true;
      this.http.delete(`${this.apiUrl}/${matricula}`).subscribe({
        next: (res: any) => {
          this.cargarAlumnos();
          this.mostrarAlerta(res.message, "success");
          this.cargando = false;
        },
        error: (err) => {
          this.mostrarAlerta(err.error?.error || "Error al eliminar", "error");
          this.cargando = false;
        }
      });
    }
  }

  confirmarPromocion() {
    const ids = this.alumnosFiltrados.filter(a => a.seleccionado).map(a => a.id_alumno);
    this.cargando = true;
    this.http.post(`${this.apiUrl}/promocion-selectiva`, { ids_alumnos: ids, semestre_destino: this.semestreDestino }).subscribe({
      next: (res: any) => {
        this.cargarAlumnos(); this.mostrarAlerta(res.message, "success");
        this.desmarcarTodos(); this.cargando = false;
      },
      error: () => { this.mostrarAlerta("Error en la promoción", "error"); this.cargando = false; }
    });
  }

  limpiarFormulario() {
    this.nuevoAlumno = { matricula: '', nombre: '', apellido: '', id_generacion: null, id_grupo: null, semestre_actual: 1, estatus: 'ACTIVO' };
  }
}
 */