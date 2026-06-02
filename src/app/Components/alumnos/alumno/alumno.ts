import { Component, OnInit, inject, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router, RouterModule, ActivatedRoute } from '@angular/router'; 
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import Swal, { SweetAlertOptions } from 'sweetalert2'; // 🔥 IMPORTANTE: Agregado SweetAlertOptions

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
  imports: [CommonModule, FormsModule, RouterModule ],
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
  dropdownPromoverAbierto: boolean = false; 
  
  dropdownGenModalAbierto: boolean = false;
  dropdownGrupoModalAbierto: boolean = false;
  
  dropdownEstatusEditAbierto: boolean = false;
  dropdownSemestreEditAbierto: boolean = false;
  dropdownGrupoEditAbierto: boolean = false;
  
  nombreGenSeleccionada: string = '-- Selecciona Generación --';
  nombreGrupoSeleccionado: string = '-- Todos los Grupos --';

  semestreActivo: number = 1; 
  semestreDestino: number = 2; 
  textoBusqueda: string = ''; 

  mostrarHistorico: boolean = false;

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

  private currentActionDropdown: HTMLElement | null = null;
  alumnoSeleccionado: any = null; 
  
  nuevoAlumno: Alumno = {
    matricula: '', nombre: '', apellido: '', fecha_nacimiento: '',
    id_generacion: null, id_grupo: null,
    semestre_actual: 1, estatus: 'ACTIVO'   
  };

  alumnoAEditar: Alumno | any = null;
  private matriculaPendiente: string | null = null;

  // ══════════════════════════════════════════════════════════════
  //  🔥 HELPER CENTRAL DE SWEETALERT2 CON MODO OSCURO
  // ══════════════════════════════════════════════════════════════
  private get esModoOscuro(): boolean {
    return (
      document.documentElement.getAttribute('data-theme') === 'dark' ||
      document.body.getAttribute('data-theme') === 'dark'
    );
  }

  private swal(opciones: SweetAlertOptions): Promise<any> {
    const oscuro = this.esModoOscuro;
    const merged: SweetAlertOptions = Object.assign(
      {} as SweetAlertOptions,
      {
        background: oscuro ? '#0f172a' : '#ffffff',
        color:      oscuro ? '#e2e8f0' : '#0f172a',
        customClass: oscuro
          ? {
              popup:         'swal-dark-popup',
              title:         'swal-dark-title',
              htmlContainer: 'swal-dark-text',
              confirmButton: 'swal-dark-confirm',
              cancelButton:  'swal-dark-cancel',
            }
          : {
              popup:         'swal-light-popup',
              confirmButton: 'swal-btn-base',
              cancelButton:  'swal-btn-cancel-base',
            },
      } as SweetAlertOptions,
      opciones
    );
    return Swal.fire(merged);
  }

  // ══════════════════════════════════════════════════════════════

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || ''; 
    this.cargarGeneraciones();
    this.cargarGrupos();
    this.cargarAlumnos(); 

    this.route.queryParams.subscribe(params => {
      if (params['generacion']) { this.filtroGeneracion = Number(params['generacion']); }
      if (params['grupo']) { this.filtroGrupo = Number(params['grupo']); }
      
      const matriculaUrl = params['matricula'] || params['buscar'];
      if (matriculaUrl) {
        this.textoBusqueda = matriculaUrl; 
        this.matriculaPendiente = matriculaUrl; 
      }
    });
  }

  get formInscripcionValido(): boolean {
    return !!(this.nuevoAlumno.matricula && this.nuevoAlumno.nombre && this.nuevoAlumno.apellido && 
              this.nuevoAlumno.fecha_nacimiento && this.nuevoAlumno.id_generacion && this.nuevoAlumno.id_grupo);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.cerrarTodosDropdowns();
    }
  }

  cerrarTodosDropdowns(excepcion: string = '') {
    if (excepcion !== 'gen') this.dropdownGenAbierto = false;
    if (excepcion !== 'grupo') this.dropdownGrupoAbierto = false;
    if (excepcion !== 'promover') this.dropdownPromoverAbierto = false;
    if (excepcion !== 'genModal') this.dropdownGenModalAbierto = false;
    if (excepcion !== 'grupoModal') this.dropdownGrupoModalAbierto = false;
    if (excepcion !== 'estatusEdit') this.dropdownEstatusEditAbierto = false;
    if (excepcion !== 'semestreEdit') this.dropdownSemestreEditAbierto = false;
    if (excepcion !== 'grupoEdit') this.dropdownGrupoEditAbierto = false;
  }

  toggleDropdownGen() { this.dropdownGenAbierto = !this.dropdownGenAbierto; this.cerrarTodosDropdowns('gen'); }
  toggleDropdownGrupo() { this.dropdownGrupoAbierto = !this.dropdownGrupoAbierto; this.cerrarTodosDropdowns('grupo'); }
  toggleDropdownPromover() { this.dropdownPromoverAbierto = !this.dropdownPromoverAbierto; this.cerrarTodosDropdowns('promover'); }

  toggleDropdownGenModal() { this.dropdownGenModalAbierto = !this.dropdownGenModalAbierto; this.cerrarTodosDropdowns('genModal'); }
  toggleDropdownGrupoModal() { 
    if (this.nuevoAlumno.id_generacion) { 
      this.dropdownGrupoModalAbierto = !this.dropdownGrupoModalAbierto; 
      this.cerrarTodosDropdowns('grupoModal'); 
    } 
  }

  toggleDropdownEstatusEdit() { this.dropdownEstatusEditAbierto = !this.dropdownEstatusEditAbierto; this.cerrarTodosDropdowns('estatusEdit'); }
  toggleDropdownSemestreEdit() { this.dropdownSemestreEditAbierto = !this.dropdownSemestreEditAbierto; this.cerrarTodosDropdowns('semestreEdit'); }
  toggleDropdownGrupoEdit() { this.dropdownGrupoEditAbierto = !this.dropdownGrupoEditAbierto; this.cerrarTodosDropdowns('grupoEdit'); }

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

  seleccionarDestinoPromover(sem: number) {
    this.semestreDestino = sem;
    this.dropdownPromoverAbierto = false;
  }

  seleccionarGenModal(id: any) {
    this.nuevoAlumno.id_generacion = id;
    this.nuevoAlumno.id_grupo = null; 
    this.dropdownGenModalAbierto = false;
  }
  
  seleccionarGrupoModal(id: any) {
    this.nuevoAlumno.id_grupo = id;
    this.dropdownGrupoModalAbierto = false;
  }

  obtenerNombreGenModal(): string {
    if (!this.nuevoAlumno.id_generacion) return '-- Selecciona --';
    const gen = this.listaGeneraciones.find(g => g.id === this.nuevoAlumno.id_generacion);
    return gen ? gen.nombre : '-- Selecciona --';
  }

  obtenerNombreGrupoModal(): string {
    if (!this.nuevoAlumno.id_grupo) return '-- Grupo --';
    const grp = this.gruposFiltradosModal.find(g => g.id_grupo === this.nuevoAlumno.id_grupo);
    return grp ? 'Grupo ' + grp.nombre_grupo : '-- Grupo --';
  }

  seleccionarEstatusEdit(estatus: any) { this.alumnoAEditar.estatus = estatus; this.dropdownEstatusEditAbierto = false; }
  
  seleccionarSemestreEdit(sem: number) { 
    this.alumnoAEditar.semestre_actual = sem; 
    this.dropdownSemestreEditAbierto = false; 
  }
  
  seleccionarGrupoEdit(id: any) { this.alumnoAEditar.id_grupo = id; this.dropdownGrupoEditAbierto = false; }

  obtenerNombreGrupoEdit(): string {
    if (!this.alumnoAEditar?.id_grupo) return '-- Grupo --';
    const grp = this.gruposEdicionFiltrados.find(g => g.id_grupo === this.alumnoAEditar.id_grupo);
    return grp ? 'Grupo ' + grp.nombre_grupo : '-- Grupo --';
  }

  private getHeaders() { return new HttpHeaders().set('Authorization', `Bearer ${this.auth.obtenerToken()}`); }

  irAPagos(matricula: string) { this.router.navigate(['/admin/caja'], { queryParams: { matricula: matricula } }); }

  confirmarResetAlumno(alumno: any) {
    this.swal({
      title: '¿Restablecer contraseña?',
      html: `
        <div style="font-size: 0.95rem; line-height: 1.5; margin-top: 5px;">
          Se generará de nuevo la clave original para:<br>
          <strong style="font-size: 1.15rem; display: block; margin-top: 10px;">${alumno.nombre} ${alumno.apellido}</strong>
        </div>
      `,
      icon: 'warning',
      width: '400px', 
      showCancelButton: true,
      allowOutsideClick: false, 
      allowEscapeKey: false,    
      confirmButtonColor: '#d97706', 
      cancelButtonColor: '#64748b',
      confirmButtonText: '<i class="fa-solid fa-key"></i> Sí, restablecer',
      cancelButtonText: 'Cancelar',
      showClass: { popup: 'swal-animate-in' },
      hideClass: { popup: 'swal-animate-out' }
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.post(`${environment.apiUrl}/alumnos/${alumno.matricula}/reset-password`, {}, { headers: this.getHeaders() })
          .subscribe({
            next: (res: any) => {
              this.swal({
                title: '¡Acceso Restaurado!',
                html: `
                  <div style="font-size: 0.95rem; margin-bottom: 12px;">La contraseña ahora es:</div>
                  <div style="font-size: 1.8rem; font-weight: 800; color: #d97706; letter-spacing: 2px; background: rgba(217, 119, 6, 0.1); padding: 10px; border-radius: 8px; border: 1px dashed rgba(217, 119, 6, 0.4); display: inline-block;">
                    ${res.password_nueva}
                  </div>
                `,
                icon: 'success', 
                width: '400px', 
                allowOutsideClick: false,
                confirmButtonColor: '#2563eb',
                showClass: { popup: 'swal-animate-in' },
                hideClass: { popup: 'swal-animate-out' }
              });
            },
            error: (err) => { 
              this.swal({ 
                title: 'Error', 
                html: err.error?.error || 'No se pudo restablecer la clave.', 
                icon: 'error', 
                allowOutsideClick: false,
                showClass: { popup: 'swal-animate-in' },
                hideClass: { popup: 'swal-animate-out' }
              }); 
            }
          });
      }
    });
  }

  alCambiarGeneracion() {
    this.filtroGrupo = 0; 
    this.nombreGrupoSeleccionado = '-- Todos los Grupos --'; 
    this.textoBusqueda = '';
    this.desmarcarTodos();
    
    const disponibles = this.semestresVisibles;
    this.semestreActivo = disponibles.length > 0 ? Math.max(...disponibles) : 1;
    this.semestreDestino = this.semestreActivo < 6 ? this.semestreActivo + 1 : 7;
  }

  alCambiarHistorico() {
    const disponibles = this.semestresVisibles;
    if (!disponibles.includes(this.semestreActivo)) {
      this.semestreActivo = disponibles.length > 0 ? Math.max(...disponibles) : 1;
      this.semestreDestino = this.semestreActivo < 6 ? this.semestreActivo + 1 : 7;
    }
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

  onBusquedaChange() {
    if (!this.textoBusqueda || this.textoBusqueda.trim() === '') {
      this.filtroGeneracion = 0;
      this.nombreGenSeleccionada = '-- Selecciona Generación --';
      this.filtroGrupo = 0;
      this.nombreGrupoSeleccionado = '-- Todos los Grupos --';
    } else {
      this.buscarAlumno();
    }
  }

  limpiarBusqueda() {
    this.textoBusqueda = '';
    this.onBusquedaChange();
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
      let alumnoPrincipal = todosLosEncontrados.find(a => a.estatus === 'ACTIVO' && !a.matricula.toLowerCase().includes('baja'));
      if (!alumnoPrincipal) alumnoPrincipal = todosLosEncontrados.find(a => !a.matricula.toLowerCase().includes('baja'));
      if (!alumnoPrincipal) alumnoPrincipal = todosLosEncontrados[0];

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

    if (this.mostrarHistorico) {
      const maxSemestre = Math.max(...alumnosDeEstaGen.map(a => a.semestre_actual));
      return Array.from({ length: maxSemestre }, (_, i) => i + 1);
    }

    const activos = alumnosDeEstaGen.filter(a => a.estatus === 'ACTIVO');
    
    if (activos.length === 0) {
      const maxSemestre = Math.max(...alumnosDeEstaGen.map(a => a.semestre_actual));
      return Array.from({ length: maxSemestre }, (_, i) => i + 1);
    }

    const conteoPorSemestre = activos.reduce((acc, alumno) => {
      acc[alumno.semestre_actual] = (acc[alumno.semestre_actual] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    let semestreMasPoblado = 1;
    let maxAlumnos = 0;

    for (const [semestre, cantidad] of Object.entries(conteoPorSemestre)) {
      if (cantidad > maxAlumnos) {
        maxAlumnos = cantidad;
        semestreMasPoblado = Number(semestre);
      }
    }

    return [semestreMasPoblado];
  }

  get alumnosFiltrados() {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    if (busqueda) {
      const terminos = busqueda.split(/\s+/); 
      const resultadosBusqueda = this.alumnos.filter(a => {
        const fullString = `${a.matricula} ${a.nombre} ${a.apellido} ${a.apellido} ${a.nombre}`.toLowerCase();
        const coincideBusqueda = terminos.every(termino => fullString.includes(termino));
        const coincideGen = this.filtroGeneracion === 0 ? true : a.id_generacion === this.filtroGeneracion;
        const coincideGrupo = this.filtroGrupo === 0 ? true : a.id_grupo === this.filtroGrupo;
        return coincideBusqueda && coincideGen && coincideGrupo;
      });
      
      return resultadosBusqueda.sort((a, b) => {
        const esBajaA = (a.estatus === 'BAJA' || a.matricula.includes('-BAJA')) ? 1 : 0;
        const esBajaB = (b.estatus === 'BAJA' || b.matricula.includes('-BAJA')) ? 1 : 0;
        if (esBajaA !== esBajaB) return esBajaA - esBajaB;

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
      const esBajaA = (a.estatus === 'BAJA' || a.matricula.includes('-BAJA')) ? 1 : 0;
      const esBajaB = (b.estatus === 'BAJA' || b.matricula.includes('-BAJA')) ? 1 : 0;
      if (esBajaA !== esBajaB) return esBajaA - esBajaB;

      const fullA = `${a.apellido || ''} ${a.nombre || ''}`.toLowerCase().trim();
      const fullB = `${b.apellido || ''} ${b.nombre || ''}`.toLowerCase().trim();
      return fullA.localeCompare(fullB);
    });
  }

  toggleActionDropdown(event: MouseEvent, matricula: string) {
    if (!matricula) return;
    this.closeActionDropdown();
    const alumno = this.alumnos.find(a => a.matricula === matricula);
    if (!alumno) return;

    const menu = document.createElement('div');
    menu.className = 'dropdown-menu show';

    let htmlContent = `<button class="dropdown-item pagos-item" data-action="pagos" data-id="${matricula}"><i class="fa-solid fa-file-invoice-dollar"></i> Estado de Cuenta</button>`;
    
    if (this.rolActual === 'SISTEMAS') {
      htmlContent += `<button class="dropdown-item key-item" data-action="reset" data-id="${matricula}"><i class="fa-solid fa-key"></i> Restablecer Clave</button>`;
    }
    
    if (this.rolActual !== 'LECTURA') {
      htmlContent += `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item edit-item" data-action="edit" data-id="${matricula}"><i class="fa-solid fa-pen"></i> Editar Alumno</button>
        <button class="dropdown-item delete-item" data-action="delete" data-id="${matricula}"><i class="fa-solid fa-trash-can"></i> Eliminar</button>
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
    menu.style.zIndex = '999999';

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

    setTimeout(() => { document.addEventListener('click', this.closeOnOutsideActionClick.bind(this), { once: true }); }, 100);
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
  seleccionarTodos(event: any) { this.alumnosFiltrados.forEach(a => a.seleccionado = event.target.checked); }
  desmarcarTodos() { this.alumnos.forEach(a => a.seleccionado = false); }

  mostrarAlerta(mensaje: string, tipo: 'error' | 'success' = 'error', duracion: number = 5000) {
    this.mensajeAlerta = mensaje; this.tipoAlerta = tipo; 
    setTimeout(() => this.mensajeAlerta = '', duracion);
  }

  cargarAlumnos() { 
    this.http.get<Alumno[]>(this.apiUrl, { headers: this.getHeaders() }).subscribe(res => {
      this.alumnos = res;
      if (this.filtroGeneracion !== 0 && !this.semestresVisibles.includes(this.semestreActivo)) {
        const disponibles = this.semestresVisibles;
        this.semestreActivo = disponibles.length > 0 ? Math.max(...disponibles) : 1;
        this.semestreDestino = this.semestreActivo < 6 ? this.semestreActivo + 1 : 7;
      }
      if (this.matriculaPendiente) {
        const alumnoEncontrado = this.alumnos.find(a => a.matricula === this.matriculaPendiente);
        if (alumnoEncontrado) {
          this.alumnoSeleccionado = alumnoEncontrado; 
          this.buscarAlumno(); 
        }
        this.matriculaPendiente = null;
      }
    }); 
  }
  
  cargarGeneraciones() { 
    this.http.get<any[]>(`${environment.apiUrl}/generaciones`, { headers: this.getHeaders() }).subscribe(res => { 
      this.listaGeneraciones = res.filter(g => g.estado === 'ACTIVA'); 
      if (this.filtroGeneracion > 0) {
        const genEncontrada = this.listaGeneraciones.find(g => g.id === this.filtroGeneracion || g.id_generacion === this.filtroGeneracion);
        if (genEncontrada) this.nombreGenSeleccionada = genEncontrada.nombre;
      }
    }); 
  }
  
  cargarGrupos() { 
    this.http.get<any[]>(`${environment.apiUrl}/grupos`, { headers: this.getHeaders() }).subscribe(res => {
      this.listaGrupos = res; 
      if (this.filtroGrupo > 0) {
        const grupoEncontrado = this.listaGrupos.find(g => g.id_grupo === this.filtroGrupo);
        if (grupoEncontrado) this.nombreGrupoSeleccionado = 'Grupo ' + grupoEncontrado.nombre_grupo;
      }
    }); 
  }

  registrarAlumno() {
    if (!this.formInscripcionValido) {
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
    const payloadEdicion = { 
      ...this.alumnoAEditar, 
      id_grupo: this.alumnoAEditar.id_grupo ? Number(this.alumnoAEditar.id_grupo) : null,
      semestre_actual: Number(this.alumnoAEditar.semestre_actual) 
    };
    
    this.http.put(`${this.apiUrl}/${this.alumnoAEditar.matricula}`, payloadEdicion, { headers: this.getHeaders() }).subscribe({
      next: () => {
        this.cargarAlumnos(); 
        this.cargando = false;
        this.cerrarModalEditar();
        
        this.swal({
          title: '¡Actualizado!',
          html: 'Los datos del alumno se modificaron correctamente.',
          icon: 'success',
          showClass: { popup: 'swal-animate-in' },
          hideClass: { popup: 'swal-animate-out' }
        });
      },
      error: (err) => { 
        this.cargando = false;
        this.swal({
          title: 'Error al actualizar',
          html: err.error?.error || "Ocurrió un error al intentar guardar los cambios.",
          icon: 'error',
          showClass: { popup: 'swal-animate-in' },
          hideClass: { popup: 'swal-animate-out' }
        });
      }
    });
  }

  liberarMatricula(matriculaOriginal: string) {
    this.swal({
      title: '¿Liberar Matrícula?',
      html: `
        <p style="font-size: 0.95rem; margin-top: 5px;">¿Estás seguro de liberar la matrícula <strong>${matriculaOriginal}</strong>?</p>
        <p style="font-size: 0.85rem; color: #ea580c; margin-top: 10px;">Esto archivará este registro agregándole "-BAJA".</p>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ea580c',
      cancelButtonColor: '#64748b',
      confirmButtonText: '<i class="fa-solid fa-unlock"></i> Sí, Liberar',
      cancelButtonText: 'Cancelar',
      showClass: { popup: 'swal-animate-in' },
      hideClass: { popup: 'swal-animate-out' }
    }).then((result) => {
      if (result.isConfirmed) {
        this.cargando = true;
        this.http.post(`${this.apiUrl}/liberar-matricula/${matriculaOriginal}`, {}, { headers: this.getHeaders() }).subscribe({
          next: (res: any) => { 
            this.swal({ title: 'Liberada', html: res.message, icon: 'success', showClass: { popup: 'swal-animate-in' }, hideClass: { popup: 'swal-animate-out' } }); 
            this.cerrarModalEditar(); 
            this.cargarAlumnos(); 
            this.cargando = false; 
          },
          error: (err) => { 
            this.swal({ title: 'Error', html: "Hubo un error al liberar la matrícula.", icon: 'error', showClass: { popup: 'swal-animate-in' }, hideClass: { popup: 'swal-animate-out' } }); 
            console.error(err); 
            this.cargando = false; 
          }
        });
      }
    });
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

  abrirModalNuevo() { 
    this.limpiarFormulario(); 
    if (this.filtroGeneracion != 0) this.nuevoAlumno.id_generacion = this.filtroGeneracion; 
    this.mostrarModal = true; 
  }
  cerrarModal() { this.mostrarModal = false; this.cerrarTodosDropdowns(); }
  
  abrirModalEditar(alumno: Alumno) { 
    this.alumnoAEditar = { ...alumno }; 
    
    if (this.alumnoAEditar.fecha_nacimiento) {
      this.alumnoAEditar.fecha_nacimiento = this.alumnoAEditar.fecha_nacimiento.split('T')[0];
    }

    if (!this.alumnoAEditar.fecha_baja) {
      const hoy = new Date();
      this.alumnoAEditar.fecha_baja = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    }
    this.mostrarModalEditar = true; 
  }
  
  cerrarModalEditar() { this.mostrarModalEditar = false; this.alumnoAEditar = null; this.cerrarTodosDropdowns(); }
  cerrarDetalle() { this.alumnoSeleccionado = null; this.cargarAlumnos(); }
  
  limpiarFormulario() { this.nuevoAlumno = { matricula: '', nombre: '', apellido: '', fecha_nacimiento: '', id_generacion: null, id_grupo: null, semestre_actual: 1, estatus: 'ACTIVO' }; }
}

/* 2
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
  dropdownPromoverAbierto: boolean = false; 
  
  dropdownGenModalAbierto: boolean = false;
  dropdownGrupoModalAbierto: boolean = false;
  
  dropdownEstatusEditAbierto: boolean = false;
  dropdownSemestreEditAbierto: boolean = false;
  dropdownGrupoEditAbierto: boolean = false;
  
  nombreGenSeleccionada: string = '-- Selecciona Generación --';
  nombreGrupoSeleccionado: string = '-- Todos los Grupos --';

  semestreActivo: number = 1; 
  semestreDestino: number = 2; 
  textoBusqueda: string = ''; 

  // 🔥 NUEVA VARIABLE PARA EL INTERRUPTOR
  mostrarHistorico: boolean = false;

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
      if (params['generacion']) { this.filtroGeneracion = Number(params['generacion']); }
      if (params['grupo']) { this.filtroGrupo = Number(params['grupo']); }
    });
  }

  get formInscripcionValido(): boolean {
    return !!(this.nuevoAlumno.matricula && this.nuevoAlumno.nombre && this.nuevoAlumno.apellido && 
              this.nuevoAlumno.fecha_nacimiento && this.nuevoAlumno.id_generacion && this.nuevoAlumno.id_grupo);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.cerrarTodosDropdowns();
    }
  }

  cerrarTodosDropdowns(excepcion: string = '') {
    if (excepcion !== 'gen') this.dropdownGenAbierto = false;
    if (excepcion !== 'grupo') this.dropdownGrupoAbierto = false;
    if (excepcion !== 'promover') this.dropdownPromoverAbierto = false;
    if (excepcion !== 'genModal') this.dropdownGenModalAbierto = false;
    if (excepcion !== 'grupoModal') this.dropdownGrupoModalAbierto = false;
    if (excepcion !== 'estatusEdit') this.dropdownEstatusEditAbierto = false;
    if (excepcion !== 'semestreEdit') this.dropdownSemestreEditAbierto = false;
    if (excepcion !== 'grupoEdit') this.dropdownGrupoEditAbierto = false;
  }

  toggleDropdownGen() { this.dropdownGenAbierto = !this.dropdownGenAbierto; this.cerrarTodosDropdowns('gen'); }
  toggleDropdownGrupo() { this.dropdownGrupoAbierto = !this.dropdownGrupoAbierto; this.cerrarTodosDropdowns('grupo'); }
  toggleDropdownPromover() { this.dropdownPromoverAbierto = !this.dropdownPromoverAbierto; this.cerrarTodosDropdowns('promover'); }

  toggleDropdownGenModal() { this.dropdownGenModalAbierto = !this.dropdownGenModalAbierto; this.cerrarTodosDropdowns('genModal'); }
  toggleDropdownGrupoModal() { 
    if (this.nuevoAlumno.id_generacion) { 
      this.dropdownGrupoModalAbierto = !this.dropdownGrupoModalAbierto; 
      this.cerrarTodosDropdowns('grupoModal'); 
    } 
  }

  toggleDropdownEstatusEdit() { this.dropdownEstatusEditAbierto = !this.dropdownEstatusEditAbierto; this.cerrarTodosDropdowns('estatusEdit'); }
  toggleDropdownSemestreEdit() { this.dropdownSemestreEditAbierto = !this.dropdownSemestreEditAbierto; this.cerrarTodosDropdowns('semestreEdit'); }
  toggleDropdownGrupoEdit() { this.dropdownGrupoEditAbierto = !this.dropdownGrupoEditAbierto; this.cerrarTodosDropdowns('grupoEdit'); }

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

  seleccionarDestinoPromover(sem: number) {
    this.semestreDestino = sem;
    this.dropdownPromoverAbierto = false;
  }

  seleccionarGenModal(id: any) {
    this.nuevoAlumno.id_generacion = id;
    this.nuevoAlumno.id_grupo = null; 
    this.dropdownGenModalAbierto = false;
  }
  
  seleccionarGrupoModal(id: any) {
    this.nuevoAlumno.id_grupo = id;
    this.dropdownGrupoModalAbierto = false;
  }

  obtenerNombreGenModal(): string {
    if (!this.nuevoAlumno.id_generacion) return '-- Selecciona --';
    const gen = this.listaGeneraciones.find(g => g.id === this.nuevoAlumno.id_generacion);
    return gen ? gen.nombre : '-- Selecciona --';
  }

  obtenerNombreGrupoModal(): string {
    if (!this.nuevoAlumno.id_grupo) return '-- Grupo --';
    const grp = this.gruposFiltradosModal.find(g => g.id_grupo === this.nuevoAlumno.id_grupo);
    return grp ? 'Grupo ' + grp.nombre_grupo : '-- Grupo --';
  }

  seleccionarEstatusEdit(estatus: any) { this.alumnoAEditar.estatus = estatus; this.dropdownEstatusEditAbierto = false; }
  seleccionarSemestreEdit(sem: number) { this.alumnoAEditar.semestre_actual = sem; this.dropdownSemestreEditAbierto = false; }
  seleccionarGrupoEdit(id: any) { this.alumnoAEditar.id_grupo = id; this.dropdownGrupoEditAbierto = false; }

  obtenerNombreGrupoEdit(): string {
    if (!this.alumnoAEditar?.id_grupo) return 'Sin Grupo';
    const grp = this.gruposEdicionFiltrados.find(g => g.id_grupo === this.alumnoAEditar.id_grupo);
    return grp ? 'Grupo ' + grp.nombre_grupo : 'Sin Grupo';
  }

  private getHeaders() { return new HttpHeaders().set('Authorization', `Bearer ${this.auth.obtenerToken()}`); }

  irAPagos(matricula: string) { this.router.navigate(['/admin/caja'], { queryParams: { matricula: matricula } }); }

  confirmarResetAlumno(alumno: any) {
    Swal.fire({
      title: '¿Restablecer contraseña?',
      html: `
        <div style="font-size: 0.95rem; line-height: 1.5; margin-top: 5px;">
          Se generará de nuevo la clave original para:<br>
          <strong style="font-size: 1.15rem; display: block; margin-top: 10px;">${alumno.nombre} ${alumno.apellido}</strong>
        </div>
      `,
      icon: 'warning',
      width: '400px', 
      showCancelButton: true,
      allowOutsideClick: false, 
      allowEscapeKey: false,    
      confirmButtonColor: '#d97706', 
      cancelButtonColor: '#64748b',
      confirmButtonText: '<i class="fa-solid fa-key"></i> Sí, restablecer',
      cancelButtonText: 'Cancelar',
      customClass: {
        popup: 'swal-custom-popup',
        title: 'swal-custom-title',
        htmlContainer: 'swal-custom-html'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.post(`${environment.apiUrl}/alumnos/${alumno.matricula}/reset-password`, {}, { headers: this.getHeaders() })
          .subscribe({
            next: (res: any) => {
              Swal.fire({
                title: '¡Acceso Restaurado!',
                html: `
                  <div style="font-size: 0.95rem; margin-bottom: 12px;">La contraseña ahora es:</div>
                  <div style="font-size: 1.8rem; font-weight: 800; color: #d97706; letter-spacing: 2px; background: rgba(217, 119, 6, 0.1); padding: 10px; border-radius: 8px; border: 1px dashed rgba(217, 119, 6, 0.4); display: inline-block;">
                    ${res.password_nueva}
                  </div>
                `,
                icon: 'success', 
                width: '400px', 
                allowOutsideClick: false,
                confirmButtonColor: '#2563eb',
                customClass: {
                  popup: 'swal-custom-popup',
                  title: 'swal-custom-title',
                  htmlContainer: 'swal-custom-html'
                }
              });
            },
            error: (err) => { 
              Swal.fire({ 
                title: 'Error', 
                text: err.error?.error || 'No se pudo restablecer la clave.', 
                icon: 'error', 
                allowOutsideClick: false,
                customClass: { popup: 'swal-custom-popup' } 
              }); 
            }
          });
      }
    });
  }

  alCambiarGeneracion() {
    this.filtroGrupo = 0; 
    this.nombreGrupoSeleccionado = '-- Todos los Grupos --'; 
    this.textoBusqueda = '';
    this.desmarcarTodos();
    
    const disponibles = this.semestresVisibles;
    this.semestreActivo = disponibles.length > 0 ? Math.max(...disponibles) : 1;
    this.semestreDestino = this.semestreActivo < 6 ? this.semestreActivo + 1 : 7;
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

  onBusquedaChange() {
    if (!this.textoBusqueda || this.textoBusqueda.trim() === '') {
      this.filtroGeneracion = 0;
      this.nombreGenSeleccionada = '-- Selecciona Generación --';
      this.filtroGrupo = 0;
      this.nombreGrupoSeleccionado = '-- Todos los Grupos --';
    } else {
      this.buscarAlumno();
    }
  }

  limpiarBusqueda() {
    this.textoBusqueda = '';
    this.onBusquedaChange();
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
      let alumnoPrincipal = todosLosEncontrados.find(a => a.estatus === 'ACTIVO' && !a.matricula.toLowerCase().includes('baja'));
      if (!alumnoPrincipal) alumnoPrincipal = todosLosEncontrados.find(a => !a.matricula.toLowerCase().includes('baja'));
      if (!alumnoPrincipal) alumnoPrincipal = todosLosEncontrados[0];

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

  // 🔥 LÓGICA DE CONTROL MANUAL DE SEMESTRES (RESPETA EL SWITCH)
  get semestresVisibles(): number[] {
    if (this.filtroGeneracion == 0) return [];
    
    const alumnosDeEstaGen = this.alumnos.filter(a => a.id_generacion == this.filtroGeneracion);
    if (alumnosDeEstaGen.length === 0) return [1]; 

    // Si el interruptor está activado, mostramos TODO del 1 al máximo
    if (this.mostrarHistorico) {
      const maxSemestre = Math.max(...alumnosDeEstaGen.map(a => a.semestre_actual));
      return Array.from({ length: maxSemestre }, (_, i) => i + 1);
    }

    // Si el interruptor está desactivado, mostramos solo semestres activos
    const semestresConActivos = new Set(
      alumnosDeEstaGen.filter(a => a.estatus === 'ACTIVO').map(a => a.semestre_actual)
    );

    if (semestresConActivos.size === 0) {
      const maxSemestre = Math.max(...alumnosDeEstaGen.map(a => a.semestre_actual));
      return Array.from({ length: maxSemestre }, (_, i) => i + 1);
    }

    return Array.from(semestresConActivos).sort((a, b) => a - b);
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

  toggleActionDropdown(event: MouseEvent, matricula: string) {
    if (!matricula) return;
    this.closeActionDropdown();
    const alumno = this.alumnos.find(a => a.matricula === matricula);
    if (!alumno) return;

    const menu = document.createElement('div');
    menu.className = 'dropdown-menu show';

    let htmlContent = `<button class="dropdown-item pagos-item" data-action="pagos" data-id="${matricula}"><i class="fa-solid fa-file-invoice-dollar"></i> Estado de Cuenta</button>`;
    
    if (this.rolActual === 'SISTEMAS') {
      htmlContent += `<button class="dropdown-item key-item" data-action="reset" data-id="${matricula}"><i class="fa-solid fa-key"></i> Restablecer Clave</button>`;
    }
    
    if (this.rolActual !== 'LECTURA') {
      htmlContent += `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item edit-item" data-action="edit" data-id="${matricula}"><i class="fa-solid fa-pen"></i> Editar Alumno</button>
        <button class="dropdown-item delete-item" data-action="delete" data-id="${matricula}"><i class="fa-solid fa-trash-can"></i> Eliminar</button>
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
    menu.style.zIndex = '999999';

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

    setTimeout(() => { document.addEventListener('click', this.closeOnOutsideActionClick.bind(this), { once: true }); }, 100);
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
  seleccionarTodos(event: any) { this.alumnosFiltrados.forEach(a => a.seleccionado = event.target.checked); }
  desmarcarTodos() { this.alumnos.forEach(a => a.seleccionado = false); }

  mostrarAlerta(mensaje: string, tipo: 'error' | 'success' = 'error', duracion: number = 5000) {
    this.mensajeAlerta = mensaje; this.tipoAlerta = tipo; 
    setTimeout(() => this.mensajeAlerta = '', duracion);
  }

  cargarAlumnos() { 
    this.http.get<Alumno[]>(this.apiUrl, { headers: this.getHeaders() }).subscribe(res => {
      this.alumnos = res;
      if (this.filtroGeneracion !== 0 && !this.semestresVisibles.includes(this.semestreActivo)) {
        const disponibles = this.semestresVisibles;
        this.semestreActivo = disponibles.length > 0 ? Math.max(...disponibles) : 1;
        this.semestreDestino = this.semestreActivo < 6 ? this.semestreActivo + 1 : 7;
      }
    }); 
  }
  
  cargarGeneraciones() { 
    this.http.get<any[]>(`${environment.apiUrl}/generaciones`, { headers: this.getHeaders() }).subscribe(res => { 
      this.listaGeneraciones = res.filter(g => g.estado === 'ACTIVA'); 
      if (this.filtroGeneracion > 0) {
        const genEncontrada = this.listaGeneraciones.find(g => g.id === this.filtroGeneracion || g.id_generacion === this.filtroGeneracion);
        if (genEncontrada) this.nombreGenSeleccionada = genEncontrada.nombre;
      }
    }); 
  }
  
  cargarGrupos() { 
    this.http.get<any[]>(`${environment.apiUrl}/grupos`, { headers: this.getHeaders() }).subscribe(res => {
      this.listaGrupos = res; 
      if (this.filtroGrupo > 0) {
        const grupoEncontrado = this.listaGrupos.find(g => g.id_grupo === this.filtroGrupo);
        if (grupoEncontrado) this.nombreGrupoSeleccionado = 'Grupo ' + grupoEncontrado.nombre_grupo;
      }
    }); 
  }

  registrarAlumno() {
    if (!this.formInscripcionValido) {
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
        this.cargarAlumnos(); 
        this.cargando = false;
        this.cerrarModalEditar();
        
        Swal.fire({
          title: '¡Actualizado!',
          text: 'Los datos del alumno se modificaron correctamente.',
          icon: 'success',
          confirmButtonColor: '#2563eb',
          customClass: {
            popup: 'swal-custom-popup',
            title: 'swal-custom-title'
          }
        });
      },
      error: (err) => { 
        this.cargando = false;
        Swal.fire({
          title: 'Error al actualizar',
          text: err.error?.error || "Ocurrió un error al intentar guardar los cambios.",
          icon: 'error',
          confirmButtonColor: '#ef4444',
          customClass: { popup: 'swal-custom-popup' }
        });
      }
    });
  }

  liberarMatricula(matriculaOriginal: string) {
    Swal.fire({
      title: '¿Liberar Matrícula?',
      html: `
        <p style="font-size: 0.95rem; margin-top: 5px;">¿Estás seguro de liberar la matrícula <strong>${matriculaOriginal}</strong>?</p>
        <p style="font-size: 0.85rem; color: #ea580c; margin-top: 10px;">Esto archivará este registro agregándole "-BAJA".</p>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ea580c',
      cancelButtonColor: '#64748b',
      confirmButtonText: '<i class="fa-solid fa-unlock"></i> Sí, Liberar',
      cancelButtonText: 'Cancelar',
      customClass: {
        popup: 'swal-custom-popup',
        title: 'swal-custom-title',
        htmlContainer: 'swal-custom-html'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.cargando = true;
        this.http.post(`${this.apiUrl}/liberar-matricula/${matriculaOriginal}`, {}, { headers: this.getHeaders() }).subscribe({
          next: (res: any) => { 
            Swal.fire({ title: 'Liberada', text: res.message, icon: 'success', customClass: { popup: 'swal-custom-popup' } }); 
            this.cerrarModalEditar(); 
            this.cargarAlumnos(); 
            this.cargando = false; 
          },
          error: (err) => { 
            Swal.fire({ title: 'Error', text: "Hubo un error al liberar la matrícula.", icon: 'error', customClass: { popup: 'swal-custom-popup' } }); 
            console.error(err); 
            this.cargando = false; 
          }
        });
      }
    });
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

  abrirModalNuevo() { 
    this.limpiarFormulario(); 
    if (this.filtroGeneracion != 0) this.nuevoAlumno.id_generacion = this.filtroGeneracion; 
    this.mostrarModal = true; 
  }
  cerrarModal() { this.mostrarModal = false; this.cerrarTodosDropdowns(); }
  
  abrirModalEditar(alumno: Alumno) { 
    this.alumnoAEditar = { ...alumno }; 
    
    if (this.alumnoAEditar.fecha_nacimiento) {
      this.alumnoAEditar.fecha_nacimiento = this.alumnoAEditar.fecha_nacimiento.split('T')[0];
    }

    if (!this.alumnoAEditar.fecha_baja) {
      const hoy = new Date();
      this.alumnoAEditar.fecha_baja = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    }
    this.mostrarModalEditar = true; 
  }
  
  cerrarModalEditar() { this.mostrarModalEditar = false; this.alumnoAEditar = null; this.cerrarTodosDropdowns(); }
  
  limpiarFormulario() { this.nuevoAlumno = { matricula: '', nombre: '', apellido: '', fecha_nacimiento: '', id_generacion: null, id_grupo: null, semestre_actual: 1, estatus: 'ACTIVO' }; }
}



 */
/* 3 import { Component, OnInit, inject, HostListener, ElementRef } from '@angular/core';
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
  dropdownPromoverAbierto: boolean = false; 
  
  dropdownGenModalAbierto: boolean = false;
  dropdownGrupoModalAbierto: boolean = false;
  
  dropdownEstatusEditAbierto: boolean = false;
  dropdownSemestreEditAbierto: boolean = false;
  dropdownGrupoEditAbierto: boolean = false;
  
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
      if (params['generacion']) { this.filtroGeneracion = Number(params['generacion']); }
      if (params['grupo']) { this.filtroGrupo = Number(params['grupo']); }
    });
  }

  // 🔥 VALIDACIÓN PARA EL BOTÓN DE INSCRIBIR
  get formInscripcionValido(): boolean {
    return !!(this.nuevoAlumno.matricula && this.nuevoAlumno.nombre && this.nuevoAlumno.apellido && 
              this.nuevoAlumno.fecha_nacimiento && this.nuevoAlumno.id_generacion && this.nuevoAlumno.id_grupo);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.cerrarTodosDropdowns();
    }
  }

  cerrarTodosDropdowns(excepcion: string = '') {
    if (excepcion !== 'gen') this.dropdownGenAbierto = false;
    if (excepcion !== 'grupo') this.dropdownGrupoAbierto = false;
    if (excepcion !== 'promover') this.dropdownPromoverAbierto = false;
    if (excepcion !== 'genModal') this.dropdownGenModalAbierto = false;
    if (excepcion !== 'grupoModal') this.dropdownGrupoModalAbierto = false;
    if (excepcion !== 'estatusEdit') this.dropdownEstatusEditAbierto = false;
    if (excepcion !== 'semestreEdit') this.dropdownSemestreEditAbierto = false;
    if (excepcion !== 'grupoEdit') this.dropdownGrupoEditAbierto = false;
  }

  toggleDropdownGen() { this.dropdownGenAbierto = !this.dropdownGenAbierto; this.cerrarTodosDropdowns('gen'); }
  toggleDropdownGrupo() { this.dropdownGrupoAbierto = !this.dropdownGrupoAbierto; this.cerrarTodosDropdowns('grupo'); }
  toggleDropdownPromover() { this.dropdownPromoverAbierto = !this.dropdownPromoverAbierto; this.cerrarTodosDropdowns('promover'); }

  toggleDropdownGenModal() { this.dropdownGenModalAbierto = !this.dropdownGenModalAbierto; this.cerrarTodosDropdowns('genModal'); }
  toggleDropdownGrupoModal() { 
    if (this.nuevoAlumno.id_generacion) { 
      this.dropdownGrupoModalAbierto = !this.dropdownGrupoModalAbierto; 
      this.cerrarTodosDropdowns('grupoModal'); 
    } 
  }

  toggleDropdownEstatusEdit() { this.dropdownEstatusEditAbierto = !this.dropdownEstatusEditAbierto; this.cerrarTodosDropdowns('estatusEdit'); }
  toggleDropdownSemestreEdit() { this.dropdownSemestreEditAbierto = !this.dropdownSemestreEditAbierto; this.cerrarTodosDropdowns('semestreEdit'); }
  toggleDropdownGrupoEdit() { this.dropdownGrupoEditAbierto = !this.dropdownGrupoEditAbierto; this.cerrarTodosDropdowns('grupoEdit'); }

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

  seleccionarDestinoPromover(sem: number) {
    this.semestreDestino = sem;
    this.dropdownPromoverAbierto = false;
  }

  seleccionarGenModal(id: any) {
    this.nuevoAlumno.id_generacion = id;
    this.nuevoAlumno.id_grupo = null; 
    this.dropdownGenModalAbierto = false;
  }
  
  seleccionarGrupoModal(id: any) {
    this.nuevoAlumno.id_grupo = id;
    this.dropdownGrupoModalAbierto = false;
  }

  obtenerNombreGenModal(): string {
    if (!this.nuevoAlumno.id_generacion) return '-- Selecciona --';
    const gen = this.listaGeneraciones.find(g => g.id === this.nuevoAlumno.id_generacion);
    return gen ? gen.nombre : '-- Selecciona --';
  }

  obtenerNombreGrupoModal(): string {
    if (!this.nuevoAlumno.id_grupo) return '-- Grupo --';
    const grp = this.gruposFiltradosModal.find(g => g.id_grupo === this.nuevoAlumno.id_grupo);
    return grp ? 'Grupo ' + grp.nombre_grupo : '-- Grupo --';
  }

  seleccionarEstatusEdit(estatus: any) { this.alumnoAEditar.estatus = estatus; this.dropdownEstatusEditAbierto = false; }
  seleccionarSemestreEdit(sem: number) { this.alumnoAEditar.semestre_actual = sem; this.dropdownSemestreEditAbierto = false; }
  seleccionarGrupoEdit(id: any) { this.alumnoAEditar.id_grupo = id; this.dropdownGrupoEditAbierto = false; }

  obtenerNombreGrupoEdit(): string {
    if (!this.alumnoAEditar?.id_grupo) return 'Sin Grupo';
    const grp = this.gruposEdicionFiltrados.find(g => g.id_grupo === this.alumnoAEditar.id_grupo);
    return grp ? 'Grupo ' + grp.nombre_grupo : 'Sin Grupo';
  }

  private getHeaders() { return new HttpHeaders().set('Authorization', `Bearer ${this.auth.obtenerToken()}`); }

  irAPagos(matricula: string) { this.router.navigate(['/admin/caja'], { queryParams: { matricula: matricula } }); }

  confirmarResetAlumno(alumno: any) {
    Swal.fire({
      title: '¿Restablecer contraseña?',
      html: `
        <div style="font-size: 0.95rem; line-height: 1.5; margin-top: 5px;">
          Se generará de nuevo la clave original para:<br>
          <strong style="font-size: 1.15rem; display: block; margin-top: 10px;">${alumno.nombre} ${alumno.apellido}</strong>
        </div>
      `,
      icon: 'warning',
      width: '400px', 
      showCancelButton: true,
      allowOutsideClick: false, 
      allowEscapeKey: false,    
      confirmButtonColor: '#d97706', 
      cancelButtonColor: '#64748b',
      confirmButtonText: '<i class="fa-solid fa-key"></i> Sí, restablecer',
      cancelButtonText: 'Cancelar',
      customClass: {
        popup: 'swal-custom-popup',
        title: 'swal-custom-title',
        htmlContainer: 'swal-custom-html'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.post(`${environment.apiUrl}/alumnos/${alumno.matricula}/reset-password`, {}, { headers: this.getHeaders() })
          .subscribe({
            next: (res: any) => {
              Swal.fire({
                title: '¡Acceso Restaurado!',
                html: `
                  <div style="font-size: 0.95rem; margin-bottom: 12px;">La contraseña ahora es:</div>
                  <div style="font-size: 1.8rem; font-weight: 800; color: #d97706; letter-spacing: 2px; background: rgba(217, 119, 6, 0.1); padding: 10px; border-radius: 8px; border: 1px dashed rgba(217, 119, 6, 0.4); display: inline-block;">
                    ${res.password_nueva}
                  </div>
                `,
                icon: 'success', 
                width: '400px', 
                allowOutsideClick: false,
                confirmButtonColor: '#2563eb',
                customClass: {
                  popup: 'swal-custom-popup',
                  title: 'swal-custom-title',
                  htmlContainer: 'swal-custom-html'
                }
              });
            },
            error: (err) => { 
              Swal.fire({ 
                title: 'Error', 
                text: err.error?.error || 'No se pudo restablecer la clave.', 
                icon: 'error', 
                allowOutsideClick: false,
                customClass: { popup: 'swal-custom-popup' } 
              }); 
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

  onBusquedaChange() {
    if (!this.textoBusqueda || this.textoBusqueda.trim() === '') {
      this.filtroGeneracion = 0;
      this.nombreGenSeleccionada = '-- Selecciona Generación --';
      this.filtroGrupo = 0;
      this.nombreGrupoSeleccionado = '-- Todos los Grupos --';
    } else {
      this.buscarAlumno();
    }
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
      let alumnoPrincipal = todosLosEncontrados.find(a => a.estatus === 'ACTIVO' && !a.matricula.toLowerCase().includes('baja'));
      if (!alumnoPrincipal) alumnoPrincipal = todosLosEncontrados.find(a => !a.matricula.toLowerCase().includes('baja'));
      if (!alumnoPrincipal) alumnoPrincipal = todosLosEncontrados[0];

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

  toggleActionDropdown(event: MouseEvent, matricula: string) {
    if (!matricula) return;
    this.closeActionDropdown();
    const alumno = this.alumnos.find(a => a.matricula === matricula);
    if (!alumno) return;

    const menu = document.createElement('div');
    menu.className = 'dropdown-menu show';

    let htmlContent = `<button class="dropdown-item pagos-item" data-action="pagos" data-id="${matricula}"><i class="fa-solid fa-file-invoice-dollar"></i> Estado de Cuenta</button>`;
    
    if (this.rolActual === 'SISTEMAS') {
      htmlContent += `<button class="dropdown-item key-item" data-action="reset" data-id="${matricula}"><i class="fa-solid fa-key"></i> Restablecer Clave</button>`;
    }
    
    if (this.rolActual !== 'LECTURA') {
      htmlContent += `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item edit-item" data-action="edit" data-id="${matricula}"><i class="fa-solid fa-pen"></i> Editar Alumno</button>
        <button class="dropdown-item delete-item" data-action="delete" data-id="${matricula}"><i class="fa-solid fa-trash-can"></i> Eliminar</button>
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
    menu.style.zIndex = '999999';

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

    setTimeout(() => { document.addEventListener('click', this.closeOnOutsideActionClick.bind(this), { once: true }); }, 100);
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
  seleccionarTodos(event: any) { this.alumnosFiltrados.forEach(a => a.seleccionado = event.target.checked); }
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
        if (genEncontrada) this.nombreGenSeleccionada = genEncontrada.nombre;
      }
    }); 
  }
  
  cargarGrupos() { 
    this.http.get<any[]>(`${environment.apiUrl}/grupos`, { headers: this.getHeaders() }).subscribe(res => {
      this.listaGrupos = res; 
      if (this.filtroGrupo > 0) {
        const grupoEncontrado = this.listaGrupos.find(g => g.id_grupo === this.filtroGrupo);
        if (grupoEncontrado) this.nombreGrupoSeleccionado = 'Grupo ' + grupoEncontrado.nombre_grupo;
      }
    }); 
  }

  registrarAlumno() {
    if (!this.formInscripcionValido) {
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
        this.cargarAlumnos(); 
        this.cargando = false;
        this.cerrarModalEditar();
        
        Swal.fire({
          title: '¡Actualizado!',
          text: 'Los datos del alumno se modificaron correctamente.',
          icon: 'success',
          confirmButtonColor: '#2563eb',
          customClass: {
            popup: 'swal-custom-popup',
            title: 'swal-custom-title'
          }
        });
      },
      error: (err) => { 
        this.cargando = false;
        Swal.fire({
          title: 'Error al actualizar',
          text: err.error?.error || "Ocurrió un error al intentar guardar los cambios.",
          icon: 'error',
          confirmButtonColor: '#ef4444',
          customClass: { popup: 'swal-custom-popup' }
        });
      }
    });
  }

  // 🔥 ACTUALIZADO CON SWEETALERT PARA LIBERAR
  liberarMatricula(matriculaOriginal: string) {
    Swal.fire({
      title: '¿Liberar Matrícula?',
      html: `
        <p style="font-size: 0.95rem; margin-top: 5px;">¿Estás seguro de liberar la matrícula <strong>${matriculaOriginal}</strong>?</p>
        <p style="font-size: 0.85rem; color: #ea580c; margin-top: 10px;">Esto archivará este registro agregándole "-BAJA".</p>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ea580c',
      cancelButtonColor: '#64748b',
      confirmButtonText: '<i class="fa-solid fa-unlock"></i> Sí, Liberar',
      cancelButtonText: 'Cancelar',
      customClass: {
        popup: 'swal-custom-popup',
        title: 'swal-custom-title',
        htmlContainer: 'swal-custom-html'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.cargando = true;
        this.http.post(`${this.apiUrl}/liberar-matricula/${matriculaOriginal}`, {}, { headers: this.getHeaders() }).subscribe({
          next: (res: any) => { 
            Swal.fire({ title: 'Liberada', text: res.message, icon: 'success', customClass: { popup: 'swal-custom-popup' } }); 
            this.cerrarModalEditar(); 
            this.cargarAlumnos(); 
            this.cargando = false; 
          },
          error: (err) => { 
            Swal.fire({ title: 'Error', text: "Hubo un error al liberar la matrícula.", icon: 'error', customClass: { popup: 'swal-custom-popup' } }); 
            console.error(err); 
            this.cargando = false; 
          }
        });
      }
    });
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

  abrirModalNuevo() { 
    this.limpiarFormulario(); 
    if (this.filtroGeneracion != 0) this.nuevoAlumno.id_generacion = this.filtroGeneracion; 
    this.mostrarModal = true; 
  }
  cerrarModal() { this.mostrarModal = false; this.cerrarTodosDropdowns(); }
  
  abrirModalEditar(alumno: Alumno) { 
    this.alumnoAEditar = { ...alumno }; 
    
    // 🔥 FORMATEO DE FECHA DE NACIMIENTO PARA QUE SE VEA EN EL INPUT YYYY-MM-DD
    if (this.alumnoAEditar.fecha_nacimiento) {
      this.alumnoAEditar.fecha_nacimiento = this.alumnoAEditar.fecha_nacimiento.split('T')[0];
    }

    if (!this.alumnoAEditar.fecha_baja) {
      const hoy = new Date();
      this.alumnoAEditar.fecha_baja = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    }
    this.mostrarModalEditar = true; 
  }
  
  cerrarModalEditar() { this.mostrarModalEditar = false; this.alumnoAEditar = null; this.cerrarTodosDropdowns(); }
  
  limpiarFormulario() { this.nuevoAlumno = { matricula: '', nombre: '', apellido: '', fecha_nacimiento: '', id_generacion: null, id_grupo: null, semestre_actual: 1, estatus: 'ACTIVO' }; }
}
 */