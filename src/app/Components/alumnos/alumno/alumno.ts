import { Component, OnInit, inject, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router, RouterModule, ActivatedRoute } from '@angular/router'; 
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import Swal from 'sweetalert2'; 

export interface Alumno {
  id_alumno?: number;
  matricula: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento?: string; 
  fecha_baja?: string; 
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
  private auth = inject(AuthService);
  private elementRef = inject(ElementRef); 
  private router = inject(Router); 
  private route = inject(ActivatedRoute); 
  private apiUrl = `${environment.apiUrl}/alumnos`;

  listaGeneraciones: any[] = [];
  listaGrupos: any[] = []; 
  alumnos: Alumno[] = []; 

  filtroGeneracion: any = 0; 
  filtroGrupo: any = 0; 
  rolActual: string = ''; 
  
  dropdownGenAbierto: boolean = false;
  dropdownGrupoAbierto: boolean = false;
  
  nombreGenSeleccionada: string = '-- Selecciona Generación --';
  nombreGrupoSeleccionado: string = '-- Todos los Grupos --';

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

  // ✅ Variable para el menú dinámico de 3 puntitos
  private currentActionDropdown: HTMLElement | null = null;

  nuevoAlumno: Alumno = {
    matricula: '', nombre: '', apellido: '', fecha_nacimiento: '',
    id_generacion: null, id_grupo: null,
    semestre_actual: 1, estatus: 'ACTIVO'   
  };

  alumnoAEditar: Alumno | any = null;

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || ''; 
    this.cargarGeneraciones();
    this.cargarGrupos();
    this.cargarAlumnos(); 

    this.route.queryParams.subscribe(params => {
      if (params['generacion']) {
        this.filtroGeneracion = Number(params['generacion']);
      }
      if (params['grupo']) {
        this.filtroGrupo = Number(params['grupo']);
      }
    });
  }

  @HostListener('document:click', ['$event'])
  cerrarDropdowns(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.dropdownGenAbierto = false;
      this.dropdownGrupoAbierto = false;
    }
  }

  toggleDropdownGen() {
    this.dropdownGenAbierto = !this.dropdownGenAbierto;
    this.dropdownGrupoAbierto = false;
  }

  toggleDropdownGrupo() {
    this.dropdownGrupoAbierto = !this.dropdownGrupoAbierto;
    this.dropdownGenAbierto = false;
  }

  seleccionarGeneracion(id: any, nombre: string) {
    this.filtroGeneracion = id;
    this.nombreGenSeleccionada = nombre;
    this.dropdownGenAbierto = false;
    this.alCambiarGeneracion();
  }

  seleccionarGrupo(id: any, nombre: string) {
    this.filtroGrupo = id;
    this.nombreGrupoSeleccionado = nombre;
    this.dropdownGrupoAbierto = false;
  }

  private getHeaders() {
    return new HttpHeaders().set('Authorization', `Bearer ${this.auth.obtenerToken()}`);
  }

  irAPagos(matricula: string) {
    // En lugar de usar un buscador genérico, mandamos la variable 'matricula' directamente
    this.router.navigate(['/admin/caja'], { queryParams: { matricula: matricula } });
  }

  confirmarResetAlumno(alumno: any) {
    Swal.fire({
      title: '¿Restablecer contraseña?',
      html: `Se generará de nuevo la clave original para:<br><br><b>${alumno.nombre} ${alumno.apellido}</b>`,
      icon: 'warning',
      showCancelButton: true,
      allowOutsideClick: false, 
      allowEscapeKey: false,    
      confirmButtonColor: '#d97706', 
      cancelButtonColor: '#64748b',
      confirmButtonText: '<i class="fa-solid fa-key"></i> Sí, restablecer',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.post(`${environment.apiUrl}/alumnos/${alumno.matricula}/reset-password`, {}, { headers: this.getHeaders() })
          .subscribe({
            next: (res: any) => {
              Swal.fire({
                title: '¡Acceso Restaurado!',
                html: `La contraseña ahora es:<br><br><b style="font-size: 2.5rem; color: #d97706; letter-spacing: 2px; background: #fffbeb; padding: 10px 20px; border-radius: 10px; border: 1px solid #fde68a;">${res.password_nueva}</b>`,
                icon: 'success',
                allowOutsideClick: false 
              });
            },
            error: (err) => {
              Swal.fire({ title: 'Error', text: err.error?.error || 'No se pudo restablecer la clave.', icon: 'error', allowOutsideClick: false });
            }
          });
      }
    });
  }

  alCambiarGeneracion() {
    this.filtroGrupo = 0; 
    this.nombreGrupoSeleccionado = '-- Todos los Grupos --'; 
    this.textoBusqueda = '';
    this.semestreActivo = 1;
    this.desmarcarTodos();
  }

  obtenerNombreGeneracion(idGen: any): string {
    if (!idGen) return 'S/G';
    const gen = this.listaGeneraciones.find(g => g.id === idGen || g.id_generacion === idGen);
    return gen ? gen.nombre : 'S/G';
  }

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

  buscarAlumno() {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    if (!busqueda) return;

    const terminos = busqueda.split(/\s+/); 

    const todosLosEncontrados = this.alumnos.filter(a => {
      const fullString = `${a.matricula} ${a.nombre} ${a.apellido} ${a.apellido} ${a.nombre}`.toLowerCase();
      return terminos.every(termino => fullString.includes(termino));
    });

    if (todosLosEncontrados.length > 0) {
      let alumnoPrincipal = todosLosEncontrados.find(a => 
        a.estatus === 'ACTIVO' && !a.matricula.toLowerCase().includes('baja')
      );

      if (!alumnoPrincipal) {
        alumnoPrincipal = todosLosEncontrados.find(a => !a.matricula.toLowerCase().includes('baja'));
      }

      if (!alumnoPrincipal) {
        alumnoPrincipal = todosLosEncontrados[0];
      }

      if (alumnoPrincipal.id_generacion) {
        this.filtroGeneracion = alumnoPrincipal.id_generacion;
        const gen = this.listaGeneraciones.find(g => g.id === alumnoPrincipal!.id_generacion || g.id_generacion === alumnoPrincipal!.id_generacion);
        this.nombreGenSeleccionada = gen ? gen.nombre : '-- Selecciona Generación --';
      }

      if (alumnoPrincipal.id_grupo) {
        this.filtroGrupo = alumnoPrincipal.id_grupo;
        const grupo = this.listaGrupos.find(g => g.id_grupo === alumnoPrincipal!.id_grupo);
        this.nombreGrupoSeleccionado = grupo ? 'Grupo ' + grupo.nombre_grupo : '-- Todos los Grupos --';
      }

      if (alumnoPrincipal.semestre_actual) {
        this.semestreActivo = alumnoPrincipal.semestre_actual;
        this.semestreDestino = this.semestreActivo < 6 ? this.semestreActivo + 1 : 7;
      }
    }
  }

  get gruposFiltroMain() {
    if (this.filtroGeneracion == 0) return [];
    return this.listaGrupos.filter(g => g.id_generacion == this.filtroGeneracion);
  }

  get gruposFiltradosModal() {
    if (!this.nuevoAlumno.id_generacion) return [];
    return this.listaGrupos.filter(g => g.id_generacion == this.nuevoAlumno.id_generacion);
  }

  get gruposEdicionFiltrados() {
    if (!this.alumnoAEditar?.id_generacion) return [];
    return this.listaGrupos.filter(g => g.id_generacion == this.alumnoAEditar.id_generacion);
  }

  get semestresVisibles(): number[] {
    if (this.filtroGeneracion == 0) return [];
    const alumnosDeEstaGen = this.alumnos.filter(a => a.id_generacion == this.filtroGeneracion);
    if (alumnosDeEstaGen.length === 0) return [1]; 
    const maxSemestre = Math.max(...alumnosDeEstaGen.map(a => a.semestre_actual));
    return Array.from({ length: maxSemestre }, (_, i) => i + 1);
  }

  get alumnosFiltrados() {
    const busqueda = this.textoBusqueda.toLowerCase().trim();

    if (busqueda) {
      const terminos = busqueda.split(/\s+/); 
      const resultadosBusqueda = this.alumnos.filter(a => {
        if (a.matricula.toLowerCase().includes('baja')) return false;

        const fullString = `${a.matricula} ${a.nombre} ${a.apellido} ${a.apellido} ${a.nombre}`.toLowerCase();
        const coincideBusqueda = terminos.every(termino => fullString.includes(termino));
        const coincideGen = this.filtroGeneracion === 0 ? true : a.id_generacion === this.filtroGeneracion;
        const coincideGrupo = this.filtroGrupo === 0 ? true : a.id_grupo === this.filtroGrupo;

        return coincideBusqueda && coincideGen && coincideGrupo;
      });
      
      return resultadosBusqueda.sort((a, b) => {
        const fullA = `${a.apellido || ''} ${a.nombre || ''}`.toLowerCase().trim();
        const fullB = `${b.apellido || ''} ${b.nombre || ''}`.toLowerCase().trim();
        return fullA.localeCompare(fullB);
      });
    }

    if (this.filtroGeneracion === 0) return [];

    return this.alumnos.filter(a => {
      const coincideGen = a.id_generacion === this.filtroGeneracion;
      const coincideGrupo = this.filtroGrupo === 0 || a.id_grupo === this.filtroGrupo;
      return coincideGen && coincideGrupo && a.semestre_actual === this.semestreActivo;
    }).sort((a, b) => {
      const fullA = `${a.apellido || ''} ${a.nombre || ''}`.toLowerCase().trim();
      const fullB = `${b.apellido || ''} ${b.nombre || ''}`.toLowerCase().trim();
      return fullA.localeCompare(fullB);
    });
  }

  // ====================== LÓGICA DEL MENÚ DE 3 PUNTOS ======================
  toggleActionDropdown(event: MouseEvent, matricula: string) {
    if (!matricula) return;
    this.closeActionDropdown();

    const alumno = this.alumnos.find(a => a.matricula === matricula);
    if (!alumno) return;

    const menu = document.createElement('div');
    menu.className = 'dropdown-menu show';

    // Construimos el HTML pieza por pieza según el Rol
    let htmlContent = `
      <button class="dropdown-item" data-action="pagos" data-id="${matricula}">
        <i class="fa-solid fa-file-invoice-dollar"></i> Estado de Cuenta
      </button>
    `;

    if (this.rolActual === 'SISTEMAS') {
      htmlContent += `
        <button class="dropdown-item text-warning" data-action="reset" data-id="${matricula}">
          <i class="fa-solid fa-key" style="color: #f59e0b;"></i> Restablecer Clave
        </button>
      `;
    }

    if (this.rolActual !== 'LECTURA') {
      htmlContent += `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item" data-action="edit" data-id="${matricula}">
          <i class="fa-solid fa-pen"></i> Editar Alumno
        </button>
        <button class="dropdown-item delete-item" data-action="delete" data-id="${matricula}">
          <i class="fa-solid fa-trash-can"></i> Eliminar
        </button>
      `;
    }

    menu.innerHTML = htmlContent;
    this.elementRef.nativeElement.appendChild(menu);
    this.currentActionDropdown = menu;

    const buttonRect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const menuHeight = menu.offsetHeight || 190;
    const menuWidth = menu.offsetWidth || 210;

    let top = buttonRect.bottom + 6;
    let left = buttonRect.right - menuWidth + 4;

    // Ajuste inteligente hacia arriba si no hay espacio
    if (top + menuHeight > window.innerHeight - 20) {
      top = buttonRect.top - menuHeight - 6;
      menu.style.transformOrigin = 'bottom right';
    } else {
      menu.style.transformOrigin = 'top right';
    }

    if (left < 10) left = buttonRect.left;

    menu.style.position = 'fixed';
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.zIndex = '9999';

    // Interceptar clics en los botones dinámicos
    menu.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        const itemMatricula = btn.getAttribute('data-id');
        const item = this.alumnos.find(a => a.matricula === itemMatricula);

        if (action === 'pagos' && itemMatricula) this.irAPagos(itemMatricula);
        if (action === 'reset' && item) this.confirmarResetAlumno(item);
        if (action === 'edit' && item) this.abrirModalEditar(item);
        if (action === 'delete' && itemMatricula) this.abrirModalEliminar(itemMatricula);

        this.closeActionDropdown();
      });
    });

    setTimeout(() => {
      document.addEventListener('click', this.closeOnOutsideActionClick.bind(this), { once: true });
    }, 100);
  }

  private closeOnOutsideActionClick(e: MouseEvent) {
    if (this.currentActionDropdown && !this.currentActionDropdown.contains(e.target as Node)) {
      this.closeActionDropdown();
    }
  }

  private closeActionDropdown() {
    if (this.currentActionDropdown) {
      this.currentActionDropdown.remove();
      this.currentActionDropdown = null;
    }
  }

  get hayAlumnosSeleccionados(): boolean { return this.alumnosFiltrados.some(a => a.seleccionado); }
  get totalSeleccionados() { return this.alumnosFiltrados.filter(a => a.seleccionado).length; }

  cambiarSemestre(semestre: number) { this.semestreActivo = semestre; this.desmarcarTodos(); this.semestreDestino = semestre < 6 ? semestre + 1 : 7; }
  
  seleccionarTodos(event: any) { 
    this.alumnosFiltrados.forEach(a => a.seleccionado = event.target.checked); 
  }
  
  desmarcarTodos() { this.alumnos.forEach(a => a.seleccionado = false); }

  mostrarAlerta(mensaje: string, tipo: 'error' | 'success' = 'error', duracion: number = 5000) {
    this.mensajeAlerta = mensaje; this.tipoAlerta = tipo; 
    setTimeout(() => this.mensajeAlerta = '', duracion);
  }

  cargarAlumnos() { this.http.get<Alumno[]>(this.apiUrl, { headers: this.getHeaders() }).subscribe(res => this.alumnos = res); }
  
  cargarGeneraciones() { 
    this.http.get<any[]>(`${environment.apiUrl}/generaciones`, { headers: this.getHeaders() }).subscribe(res => { 
      this.listaGeneraciones = res.filter(g => g.estado === 'ACTIVA'); 
      if (this.filtroGeneracion > 0) {
        const genEncontrada = this.listaGeneraciones.find(g => g.id === this.filtroGeneracion || g.id_generacion === this.filtroGeneracion);
        if (genEncontrada) {
          this.nombreGenSeleccionada = genEncontrada.nombre;
        }
      }
    }); 
  }
  
  cargarGrupos() { 
    this.http.get<any[]>(`${environment.apiUrl}/grupos`, { headers: this.getHeaders() }).subscribe(res => {
      this.listaGrupos = res; 
      if (this.filtroGrupo > 0) {
        const grupoEncontrado = this.listaGrupos.find(g => g.id_grupo === this.filtroGrupo);
        if (grupoEncontrado) {
          this.nombreGrupoSeleccionado = 'Grupo ' + grupoEncontrado.nombre_grupo;
        }
      }
    }); 
  }

  registrarAlumno() {
    if (!this.nuevoAlumno.id_generacion || !this.nuevoAlumno.id_grupo || !this.nuevoAlumno.matricula || !this.nuevoAlumno.fecha_nacimiento) {
      this.mostrarAlerta("⚠️ Completa los campos obligatorios.", "error"); return;
    }
    this.cargando = true;
    const payload = { ...this.nuevoAlumno, id_generacion: Number(this.nuevoAlumno.id_generacion), id_grupo: Number(this.nuevoAlumno.id_grupo) };
    this.http.post(this.apiUrl, payload, { headers: this.getHeaders() }).subscribe({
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
    this.http.put(`${this.apiUrl}/${this.alumnoAEditar.matricula}`, payloadEdicion, { headers: this.getHeaders() }).subscribe({
      next: () => {
        this.cargarAlumnos(); this.mostrarAlerta("Trayectoria actualizada", "success");
        setTimeout(() => this.cerrarModalEditar(), 1000); this.cargando = false;
      },
      error: (err) => { this.mostrarAlerta(err.error?.error || "Error al actualizar", "error"); this.cargando = false; }
    });
  }

  liberarMatricula(matriculaOriginal: string) {
    if (confirm(`¿Estás seguro de liberar la matrícula ${matriculaOriginal}?\n\nEsto archivará este registro agregándole "-BAJA" para que puedas inscribir al alumno como nuevo en otra generación sin perder su historial viejo.`)) {
      this.cargando = true;
      this.http.post(`${this.apiUrl}/liberar-matricula/${matriculaOriginal}`, {}, { headers: this.getHeaders() }).subscribe({
        next: (res: any) => {
          alert(res.message);
          this.cerrarModalEditar();
          this.cargarAlumnos();
          this.cargando = false;
        },
        error: (err) => {
          alert("Hubo un error al liberar la matrícula.");
          console.error(err);
          this.cargando = false;
        }
      });
    }
  }

  abrirModalEliminar(matricula: string) { this.matriculaAEliminar = matricula; this.mostrarModalEliminar = true; }
  cerrarModalEliminar() { this.mostrarModalEliminar = false; this.matriculaAEliminar = ''; }

  confirmarEliminacion() {
    this.cargando = true;
    this.http.delete(`${this.apiUrl}/${this.matriculaAEliminar}`, { headers: this.getHeaders() }).subscribe({
      next: () => { this.cargarAlumnos(); this.mostrarAlerta("Alumno eliminado", "success"); this.cerrarModalEliminar(); this.cargando = false; },
      error: (err) => { this.mostrarAlerta(err.error?.error || "Error al eliminar", "error"); this.cargando = false; }
    });
  }

  abrirModalPromover() { this.mostrarModalPromover = true; }
  cerrarModalPromover() { this.mostrarModalPromover = false; }

  confirmarPromocion() {
    const ids = this.alumnosFiltrados.filter((a: Alumno) => a.seleccionado).map((a: Alumno) => a.id_alumno);
    this.cargando = true;
    this.http.post(`${this.apiUrl}/promocion-selectiva`, { ids_alumnos: ids, semestre_destino: this.semestreDestino }, { headers: this.getHeaders() }).subscribe({
      next: (res: any) => { this.cargarAlumnos(); this.mostrarAlerta(res.message, "success"); this.desmarcarTodos(); this.cerrarModalPromover(); this.cargando = false; },
      error: () => { this.mostrarAlerta("Error en la promoción", "error"); this.cargando = false; }
    });
  }

  abrirModalNuevo() { this.limpiarFormulario(); if (this.filtroGeneracion != 0) this.nuevoAlumno.id_generacion = this.filtroGeneracion; this.mostrarModal = true; }
  cerrarModal() { this.mostrarModal = false; }
  
  abrirModalEditar(alumno: Alumno) { 
    this.alumnoAEditar = { ...alumno }; 
    
    if (!this.alumnoAEditar.fecha_baja) {
      const hoy = new Date();
      const anio = hoy.getFullYear();
      const mes = String(hoy.getMonth() + 1).padStart(2, '0');
      const dia = String(hoy.getDate()).padStart(2, '0');
      this.alumnoAEditar.fecha_baja = `${anio}-${mes}-${dia}`;
    }
    this.mostrarModalEditar = true; 
  }
  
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