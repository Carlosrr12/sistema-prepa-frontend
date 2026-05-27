import { Component, OnInit, inject, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

export interface GrupoCiclo {
  id?: number;
  id_generacion?: number;
  nombre?: string;
  nombre_generacion: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: 'ACTIVA' | 'CERRADA';
  activos?: number;
  bajas?: number;
}

@Component({
  selector: 'app-generaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './generaciones.html',
  styleUrls: ['./generaciones.css']
})
export class GeneracionesComponent implements OnInit {

  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private elementRef = inject(ElementRef);

  private apiUrl = `${environment.apiUrl}/generaciones`;
  
  listaGrupos: GrupoCiclo[] = [];
  textoBusqueda: string = '';
  rolActual: string = '';

  mostrarModal = false;
  mostrarModalEliminar = false;
  mostrarModalEstado = false;
  modoEdicion = false;
  cargando = true;

  generacionAEliminar: GrupoCiclo | null = null;
  generacionAEstado: GrupoCiclo | null = null;
  private currentDropdown: HTMLElement | null = null;

  nuevoRegistro: GrupoCiclo = {
    nombre_generacion: '',
    fecha_inicio: '',
    fecha_fin: '',
    estado: 'ACTIVA'
  };

  alertaNombre: boolean = false;
  mensajeError: string = ''; // 🔥 NUEVA VARIABLE PARA LA ALERTA ELEGANTE

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || '';
    this.route.queryParams.subscribe(params => {
      if (params['buscar']) this.textoBusqueda = params['buscar'];
    });
    this.cargarDatos();
  }

  cargarDatos() {
    this.cargando = true;
    this.http.get<GrupoCiclo[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.listaGrupos = data.sort((a, b) => a.estado === 'CERRADA' ? 1 : -1);
        this.cargando = false;
      },
      error: (err) => {
        console.error(err);
        this.cargando = false;
      }
    });
  }

  get datosFiltrados() {
    let filtrados = this.listaGrupos;
    if (this.textoBusqueda) {
      const busqueda = this.textoBusqueda.toLowerCase();
      filtrados = filtrados.filter(g =>
        (g.nombre || '').toLowerCase().includes(busqueda) ||
        (g.nombre_generacion || '').toLowerCase().includes(busqueda)
      );
    }
    return filtrados;
  }

  // 🔥 VALIDACIÓN INTELIGENTE 1: Verifica que el ciclo sea exactamente de 3 años
  get errorNombreCiclo(): boolean {
    const nombre = this.nuevoRegistro.nombre_generacion?.trim();
    if (!nombre || nombre.length < 9) return false; // Solo valida cuando ya escribieron completo (ej. 2024-2027)
    
    const regex = /^(\d{4})-(\d{4})$/;
    const match = nombre.match(regex);
    if (!match) return true; // Formato incorrecto
    
    const anioInicio = parseInt(match[1], 10);
    const anioFin = parseInt(match[2], 10);
    
    return (anioFin - anioInicio !== 3); // Retorna true si hay un error (no son 3 años)
  }

  // 🔥 VALIDACIÓN INTELIGENTE 2: Verifica que la fecha de fin sea mayor a la de inicio
  get errorFechas(): boolean {
    if (!this.nuevoRegistro.fecha_inicio || !this.nuevoRegistro.fecha_fin) return false;
    const inicio = new Date(this.nuevoRegistro.fecha_inicio);
    const fin = new Date(this.nuevoRegistro.fecha_fin);
    return fin <= inicio; // Retorna true si hay error (termina antes o el mismo día que empieza)
  }

  // 🔥 CONDICIÓN DEL BOTÓN: No se enciende si hay errores
  get formularioValido(): boolean {
    return !!(this.nuevoRegistro.nombre_generacion?.trim() && 
              this.nuevoRegistro.fecha_inicio && 
              this.nuevoRegistro.fecha_fin &&
              !this.errorNombreCiclo && 
              !this.errorFechas);
  }

  validarNombreGeneracion(event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey || event.key.length > 1) return;
    if (!/^[0-9-]$/.test(event.key)) {
      event.preventDefault();
      this.alertaNombre = true;
      setTimeout(() => this.alertaNombre = false, 2500);
    }
  }

  formatearNombreGeneracion(texto: string): string {
    if (!texto) return '';
    return texto.replace(/[^0-9-]/g, '');
  }

  // Limpia el mensaje de error rojo cuando el usuario empieza a escribir de nuevo
  limpiarError() {
    this.mensajeError = '';
  }

  // ====================== MENÚ DE 3 PUNTITOS DINÁMICO ======================
  toggleDropdown(event: MouseEvent, id: number | undefined) {
    if (!id) return;
    this.closeDropdown();

    const gen = this.listaGrupos.find(g => (g.id || g.id_generacion) === id);
    if (!gen) return;

    const menu = document.createElement('div');
    menu.className = 'dropdown-menu show';

    menu.innerHTML = `
      <button class="dropdown-item groups-item" data-action="grupos" data-id="${id}">
        <i class="fa-solid fa-layer-group"></i> Ver Grupos
      </button>
      <button class="dropdown-item students-item" data-action="alumnos" data-id="${id}">
        <i class="fa-solid fa-users-viewfinder"></i> Ver Alumnos
      </button>
      ${this.rolActual !== 'LECTURA' ? `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item edit-item" data-action="edit" data-id="${id}">
          <i class="fa-solid fa-pen"></i> Editar
        </button>
        <button class="dropdown-item status-item" data-action="estado" data-id="${id}">
          <i class="fa-solid fa-power-off"></i> ${gen.estado === 'ACTIVA' ? 'Cerrar Ciclo' : 'Reabrir Ciclo'}
        </button>
        <button class="dropdown-item delete-item" data-action="delete" data-id="${id}">
          <i class="fa-solid fa-trash-can"></i> Eliminar
        </button>
      ` : ''}
    `;

    this.elementRef.nativeElement.appendChild(menu);
    this.currentDropdown = menu;

    const buttonRect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const menuHeight = menu.offsetHeight || 220;
    const menuWidth = menu.offsetWidth || 210;

    let top = buttonRect.bottom + 6;
    let left = buttonRect.right - menuWidth + 4;

    if (top + menuHeight > window.innerHeight - 20) {
      top = buttonRect.top - menuHeight - 6;
    }
    if (left < 10) left = buttonRect.left;

    menu.style.position = 'fixed';
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.zIndex = '9999';

    menu.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.getAttribute('data-action');
        const itemId = Number(btn.getAttribute('data-id'));
        const item = this.listaGrupos.find(g => (g.id || g.id_generacion) === itemId);

        this.closeDropdown();

        if (action === 'grupos') this.router.navigate(['/admin/grupos'], { queryParams: { generacion: itemId } });
        if (action === 'alumnos') this.router.navigate(['/admin/alumnos'], { queryParams: { generacion: itemId } });
        if (action === 'edit' && item) this.abrirModalEditar(item);
        if (action === 'estado' && item) this.abrirModalEstado(item);
        if (action === 'delete' && item) this.abrirModalEliminar(item);
      });
    });

    setTimeout(() => { document.addEventListener('click', this.closeOnOutsideClick.bind(this), { once: true }); }, 100);
  }

  private closeOnOutsideClick(e: MouseEvent) {
    if (this.currentDropdown && !this.currentDropdown.contains(e.target as Node)) { this.closeDropdown(); }
  }

  private closeDropdown() {
    if (this.currentDropdown) {
      this.currentDropdown.remove();
      this.currentDropdown = null;
    }
  }

  // ====================== MÉTODOS DE MODALES Y CRUD ======================
  abrirModalNuevo() {
    this.modoEdicion = false;
    this.nuevoRegistro = { nombre_generacion: '', fecha_inicio: '', fecha_fin: '', estado: 'ACTIVA' };
    this.alertaNombre = false;
    this.mensajeError = ''; // Limpiamos el error visual al abrir
    this.mostrarModal = true;
  }

  abrirModalEditar(item: GrupoCiclo) {
    this.modoEdicion = true;
    this.nuevoRegistro = { ...item, nombre_generacion: item.nombre || item.nombre_generacion };
    this.alertaNombre = false;
    this.mensajeError = ''; // Limpiamos el error visual al abrir
    this.mostrarModal = true;
  }

  cerrarModal() { this.mostrarModal = false; }

  guardarRegistro() {
    this.mensajeError = ''; // Reseteamos errores previos
    const nombreIngresado = this.nuevoRegistro.nombre_generacion.trim();
    const idActual = this.nuevoRegistro.id || this.nuevoRegistro.id_generacion;

    // VALIDACIÓN: Evitar guardar si la generación ya existe
    const existeDuplicado = this.listaGrupos.some(gen => 
      (gen.nombre || gen.nombre_generacion) === nombreIngresado && 
      (gen.id || gen.id_generacion) !== idActual
    );

    if (existeDuplicado) {
      this.mensajeError = 'Este ciclo escolar ya existe en la base de datos.';
      return; 
    }

    const payload = {
      nombre: nombreIngresado,
      fecha_inicio: this.nuevoRegistro.fecha_inicio,
      fecha_fin: this.nuevoRegistro.fecha_fin,
      estado: this.nuevoRegistro.estado
    };

    const peticion = (this.modoEdicion && idActual)
      ? this.http.put(`${this.apiUrl}/${idActual}`, payload)
      : this.http.post(this.apiUrl, payload);

    peticion.subscribe({
      next: () => { this.cargarDatos(); this.cerrarModal(); },
      error: (err: HttpErrorResponse) => {
        this.mensajeError = err.error?.error || 'Error al conectar con el servidor.';
      }
    });
  }

  abrirModalEstado(item: GrupoCiclo) {
    this.generacionAEstado = item;
    this.mostrarModalEstado = true;
  }

  cerrarModalEstado() {
    this.mostrarModalEstado = false;
    this.generacionAEstado = null;
  }

  confirmarCambioEstado() {
    if (!this.generacionAEstado) return;
    const nuevoEstado = this.generacionAEstado.estado === 'ACTIVA' ? 'CERRADA' : 'ACTIVA';
    const id = this.generacionAEstado.id || this.generacionAEstado.id_generacion;

    this.http.put(`${this.apiUrl}/${id}`, { estado: nuevoEstado }).subscribe({
      next: () => { this.cargarDatos(); this.cerrarModalEstado(); },
      error: (err: HttpErrorResponse) => {
        alert(err.error?.error || 'Error al cambiar estado');
        this.cerrarModalEstado();
      }
    });
  }

  abrirModalEliminar(item: GrupoCiclo) {
    this.generacionAEliminar = item;
    this.mostrarModalEliminar = true;
  }

  cerrarModalEliminar() {
    this.mostrarModalEliminar = false;
    this.generacionAEliminar = null;
  }

  confirmarEliminacion() {
    const id = this.generacionAEliminar?.id || this.generacionAEliminar?.id_generacion;
    if (!id) return;

    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => { this.cargarDatos(); this.cerrarModalEliminar(); },
      error: (err: HttpErrorResponse) => {
        alert(err.error?.error || 'No se puede eliminar la generación.');
        this.cerrarModalEliminar();
      }
    });
  }
}

/* import { Component, OnInit, inject, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

export interface GrupoCiclo {
  id?: number;
  id_generacion?: number;
  nombre?: string;
  nombre_generacion: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: 'ACTIVA' | 'CERRADA';
  activos?: number;
  bajas?: number;
}

@Component({
  selector: 'app-generaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './generaciones.html',
  styleUrls: ['./generaciones.css']
})
export class GeneracionesComponent implements OnInit {

  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private elementRef = inject(ElementRef); // ✅ INYECTADO PARA QUE AGARRE EL CSS

  private apiUrl = `${environment.apiUrl}/generaciones`;
  
  listaGrupos: GrupoCiclo[] = [];
  textoBusqueda: string = '';
  rolActual: string = '';

  mostrarModal = false;
  mostrarModalEliminar = false;
  mostrarModalEstado = false;
  modoEdicion = false;
  cargando = true;

  generacionAEliminar: GrupoCiclo | null = null;
  generacionAEstado: GrupoCiclo | null = null;

  private currentDropdown: HTMLElement | null = null;

  nuevoRegistro: GrupoCiclo = {
    nombre_generacion: '',
    fecha_inicio: '',
    fecha_fin: '',
    estado: 'ACTIVA'
  };

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || '';
    this.route.queryParams.subscribe(params => {
      if (params['buscar']) this.textoBusqueda = params['buscar'];
    });
    this.cargarDatos();
  }

  cargarDatos() {
    this.cargando = true;
    this.http.get<GrupoCiclo[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.listaGrupos = data.sort((a, b) => a.estado === 'CERRADA' ? 1 : -1);
        this.cargando = false;
      },
      error: (err) => {
        console.error(err);
        this.cargando = false;
      }
    });
  }

  get datosFiltrados() {
    let filtrados = this.listaGrupos;
    if (this.textoBusqueda) {
      const busqueda = this.textoBusqueda.toLowerCase();
      filtrados = filtrados.filter(g =>
        (g.nombre || '').toLowerCase().includes(busqueda) ||
        (g.nombre_generacion || '').toLowerCase().includes(busqueda)
      );
    }
    return filtrados;
  }

  get formularioValido(): boolean {
    return !!(this.nuevoRegistro.nombre_generacion?.trim() && 
              this.nuevoRegistro.fecha_inicio && 
              this.nuevoRegistro.fecha_fin);
  }

  // ====================== MENÚ DE 3 PUNTITOS DINÁMICO ======================
  toggleDropdown(event: MouseEvent, id: number | undefined) {
    if (!id) return;

    this.closeDropdown();

    const gen = this.listaGrupos.find(g => (g.id || g.id_generacion) === id);
    if (!gen) return;

    const menu = document.createElement('div');
    menu.className = 'dropdown-menu show';

    // ✅ CORRECCIÓN 1: TODO SON BOTONES CON DATA-ACTION
    menu.innerHTML = `
      <button class="dropdown-item" data-action="grupos" data-id="${id}">
        <i class="fa-solid fa-layer-group"></i> Ver Grupos
      </button>
      <button class="dropdown-item" data-action="alumnos" data-id="${id}">
        <i class="fa-solid fa-users-viewfinder"></i> Ver Alumnos
      </button>
      ${this.rolActual !== 'LECTURA' ? `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item" data-action="edit" data-id="${id}">
          <i class="fa-solid fa-pen"></i> Editar
        </button>
        <button class="dropdown-item" data-action="estado" data-id="${id}">
          <i class="fa-solid fa-power-off"></i> ${gen.estado === 'ACTIVA' ? 'Cerrar Ciclo' : 'Reabrir Ciclo'}
        </button>
        <button class="dropdown-item delete-item" data-action="delete" data-id="${id}">
          <i class="fa-solid fa-trash-can"></i> Eliminar
        </button>
      ` : ''}
    `;

    // ✅ CORRECCIÓN 2: INYECTAR EN ELEMENTREF PARA QUE HEREDE CSS
    this.elementRef.nativeElement.appendChild(menu);
    this.currentDropdown = menu;

    const buttonRect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const menuHeight = menu.offsetHeight || 220;
    const menuWidth = menu.offsetWidth || 210;

    let top = buttonRect.bottom + 6;
    let left = buttonRect.right - menuWidth + 4;

    // Si no cabe abajo → abrir hacia arriba
    if (top + menuHeight > window.innerHeight - 20) {
      top = buttonRect.top - menuHeight - 6;
    }

    // Evitar que se salga por la izquierda
    if (left < 10) left = buttonRect.left;

    menu.style.position = 'fixed';
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.zIndex = '9999';

    // ✅ CORRECCIÓN 3: CAPTURAR EVENTOS PARA NAVEGACIÓN Y MODALES
    menu.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        const itemId = Number(btn.getAttribute('data-id'));
        const item = this.listaGrupos.find(g => (g.id || g.id_generacion) === itemId);

        if (action === 'grupos') this.router.navigate(['/admin/grupos'], { queryParams: { generacion: itemId } });
        if (action === 'alumnos') this.router.navigate(['/admin/alumnos'], { queryParams: { generacion: itemId } });
        if (action === 'edit' && item) this.abrirModalEditar(item);
        if (action === 'estado' && item) this.abrirModalEstado(item);
        if (action === 'delete' && item) this.abrirModalEliminar(item);

        this.closeDropdown();
      });
    });

    setTimeout(() => {
      document.addEventListener('click', this.closeOnOutsideClick.bind(this), { once: true });
    }, 100);
  }

  private closeOnOutsideClick(e: MouseEvent) {
    if (this.currentDropdown && !this.currentDropdown.contains(e.target as Node)) {
      this.closeDropdown();
    }
  }

  private closeDropdown() {
    if (this.currentDropdown) {
      this.currentDropdown.remove();
      this.currentDropdown = null;
    }
  }

  // ====================== MÉTODOS EXISTENTES ======================
  abrirModalNuevo() {
    this.modoEdicion = false;
    this.nuevoRegistro = { nombre_generacion: '', fecha_inicio: '', fecha_fin: '', estado: 'ACTIVA' };
    this.mostrarModal = true;
  }

  abrirModalEditar(item: GrupoCiclo) {
    this.modoEdicion = true;
    this.nuevoRegistro = { ...item, nombre_generacion: item.nombre || item.nombre_generacion };
    this.mostrarModal = true;
  }

  cerrarModal() { this.mostrarModal = false; }

  guardarRegistro() {
    const payload = {
      nombre: this.nuevoRegistro.nombre_generacion,
      fecha_inicio: this.nuevoRegistro.fecha_inicio,
      fecha_fin: this.nuevoRegistro.fecha_fin,
      estado: this.nuevoRegistro.estado
    };

    const id = this.nuevoRegistro.id || this.nuevoRegistro.id_generacion;
    const peticion = (this.modoEdicion && id)
      ? this.http.put(`${this.apiUrl}/${id}`, payload)
      : this.http.post(this.apiUrl, payload);

    peticion.subscribe({
      next: () => { this.cargarDatos(); this.cerrarModal(); },
      error: (err: HttpErrorResponse) => alert(err.error?.error || 'Error en la operación')
    });
  }

  abrirModalEstado(item: GrupoCiclo) {
    this.generacionAEstado = item;
    this.mostrarModalEstado = true;
  }

  cerrarModalEstado() {
    this.mostrarModalEstado = false;
    this.generacionAEstado = null;
  }

  confirmarCambioEstado() {
    if (!this.generacionAEstado) return;
    const nuevoEstado = this.generacionAEstado.estado === 'ACTIVA' ? 'CERRADA' : 'ACTIVA';
    const id = this.generacionAEstado.id || this.generacionAEstado.id_generacion;

    this.http.put(`${this.apiUrl}/${id}`, { estado: nuevoEstado }).subscribe({
      next: () => {
        this.cargarDatos();
        this.cerrarModalEstado();
      },
      error: (err: HttpErrorResponse) => {
        alert(err.error?.error || 'Error al cambiar estado');
        this.cerrarModalEstado();
      }
    });
  }

  abrirModalEliminar(item: GrupoCiclo) {
    this.generacionAEliminar = item;
    this.mostrarModalEliminar = true;
  }

  cerrarModalEliminar() {
    this.mostrarModalEliminar = false;
    this.generacionAEliminar = null;
  }

  confirmarEliminacion() {
    const id = this.generacionAEliminar?.id || this.generacionAEliminar?.id_generacion;
    if (!id) return;

    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => { this.cargarDatos(); this.cerrarModalEliminar(); },
      error: (err: HttpErrorResponse) => {
        alert(err.error?.error || 'No se puede eliminar la generación.');
        this.cerrarModalEliminar();
      }
    });
  }
}
 */
