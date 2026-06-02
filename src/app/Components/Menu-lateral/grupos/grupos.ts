import { Component, OnInit, inject, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

export interface Grupo {
  id_grupo?: number;
  nombre_grupo: string;
  turno: 'Matutino' | 'Vespertino';
  id_generacion: number;
  nombre_gen?: string; 
  total_alumnos?: number; 
  semestre_actual?: number; 
}

@Component({
  selector: 'app-grupos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './grupos.html',
  styleUrls: ['./grupos.css']
})
export class GruposComponent implements OnInit {
  
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private elementRef = inject(ElementRef);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private apiUrl = `${environment.apiUrl}/grupos`; 
  private apiGen = `${environment.apiUrl}/generaciones`; 

  grupos: Grupo[] = [];
  generacionesDisponibles: any[] = []; 
  
  textoBusqueda: string = '';
  filtroGeneracion: number = 0;
  filtroLetra: string = '';
  rolActual: string = ''; 

  // ✅ DROPDOWNS DEL TOOLBAR (FILTROS)
  dropdownGenAbierto: boolean = false;
  dropdownLetraAbierto: boolean = false;
  nombreGenSeleccionada: string = '-- Todas las Generaciones --';
  nombreLetraSeleccionado: string = '-- Todos los Grupos --';

  // ✅ DROPDOWNS DEL MODAL (CREAR/EDITAR)
  dropdownModalLetraAbierto: boolean = false;
  dropdownModalGenAbierto: boolean = false;
  nombreModalLetra: string = '-- Selecciona --';
  nombreModalGen: string = '-- Selecciona el ciclo escolar --';

  mostrarModal: boolean = false;
  modoEdicion: boolean = false;
  cargando: boolean = true;
  mensajeAlerta: string = '';

  mostrarModalEliminar: boolean = false;
  grupoAEliminar: Grupo | null = null;

  // Variable para el menú de los 3 puntitos
  private currentActionDropdown: HTMLElement | null = null;

  nuevoGrupo: Grupo = {
    nombre_grupo: '', 
    turno: 'Vespertino', 
    id_generacion: 0
  };

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || ''; 
    this.cargarGrupos();
    this.cargarGeneraciones();

    this.route.queryParams.subscribe(params => {
      if (params['generacion']) {
        this.filtroGeneracion = Number(params['generacion']);
      }
    });
  }

  @HostListener('document:click', ['$event'])
  cerrarDropdowns(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.dropdownGenAbierto = false;
      this.dropdownLetraAbierto = false;
      this.dropdownModalLetraAbierto = false;
      this.dropdownModalGenAbierto = false;
    }
  }

  // 🔥 EVENTO ENTER GLOBAL INTELIGENTE Y CORREGIDO
  @HostListener('document:keydown.enter', ['$event'])
  manejarEnter(event: Event) {
    // 1. Si está el modal de Crear/Editar abierto y el formulario es válido
    if (this.mostrarModal && this.formularioValido) {
      event.preventDefault(); // Evita comportamientos por defecto del navegador
      this.guardarGrupo();
    } 
    // 2. Si está el modal de Eliminar abierto y no está cargando
    else if (this.mostrarModalEliminar && !this.cargando) {
      event.preventDefault();
      this.confirmarEliminacion();
    }
  }

  // ====================== LÓGICA DE FILTROS ======================
  toggleDropdownGen() { this.dropdownGenAbierto = !this.dropdownGenAbierto; this.dropdownLetraAbierto = false; }
  toggleDropdownLetra() { this.dropdownLetraAbierto = !this.dropdownLetraAbierto; this.dropdownGenAbierto = false; }
  
  seleccionarGeneracion(id: number, nombre: string) {
    this.filtroGeneracion = id;
    this.nombreGenSeleccionada = nombre;
    this.dropdownGenAbierto = false;
  }

  seleccionarLetra(valor: string, texto: string) {
    this.filtroLetra = valor;
    this.nombreLetraSeleccionado = texto;
    this.dropdownLetraAbierto = false;
  }

  // ====================== LÓGICA DE MODAL DE GRUPOS ======================
  toggleModalLetra() { this.dropdownModalLetraAbierto = !this.dropdownModalLetraAbierto; this.dropdownModalGenAbierto = false; }
  toggleModalGen() { this.dropdownModalGenAbierto = !this.dropdownModalGenAbierto; this.dropdownModalLetraAbierto = false; }

  seleccionarModalLetra(valor: string) {
    this.nuevoGrupo.nombre_grupo = valor;
    this.nombreModalLetra = 'Grupo ' + valor;
    this.dropdownModalLetraAbierto = false;
  }

  seleccionarModalGen(id: number, nombre: string) {
    this.nuevoGrupo.id_generacion = id;
    this.nombreModalGen = nombre;
    this.dropdownModalGenAbierto = false;
  }

  mostrarAlerta(mensaje: string) {
    this.mensajeAlerta = mensaje;
    setTimeout(() => this.mensajeAlerta = '', 4000);
  }

  cargarGrupos() {
    this.cargando = true;
    this.http.get<Grupo[]>(this.apiUrl).subscribe({
      next: (data) => { 
        this.grupos = data; 
        this.cargando = false; 
      },
      error: () => { this.cargando = false; }
    });
  }

  cargarGeneraciones() {
    this.http.get<any[]>(this.apiGen).subscribe({
      next: (data) => { 
        this.generacionesDisponibles = data.filter(g => g.estado === 'ACTIVA'); 
        
        if (this.filtroGeneracion > 0) {
          const genEncontrada = data.find(g => g.id === this.filtroGeneracion);
          if (genEncontrada) {
            this.nombreGenSeleccionada = genEncontrada.nombre;
          }
        }
      },
      error: (err) => console.error('Error al cargar generaciones', err)
    });
  }

  get gruposFiltrados() {
    return this.grupos.filter(g => {
      const busqueda = this.textoBusqueda.toLowerCase();
      const coincideBusqueda = !this.textoBusqueda || g.nombre_grupo.toLowerCase().includes(busqueda) || (g.nombre_gen && g.nombre_gen.toLowerCase().includes(busqueda));
      const coincideGen = this.filtroGeneracion == 0 || g.id_generacion == this.filtroGeneracion;
      const coincideLetra = !this.filtroLetra || g.nombre_grupo.toUpperCase() === this.filtroLetra;
      return coincideBusqueda && coincideGen && coincideLetra;
    });
  }

  get formularioValido(): boolean {
    return !!(this.nuevoGrupo.nombre_grupo && this.nuevoGrupo.id_generacion > 0);
  }

  // ====================== MENÚ DE 3 PUNTITOS DINÁMICO ======================
  toggleActionDropdown(event: MouseEvent, idGrupo: number | undefined) {
    if (!idGrupo) return;

    this.closeActionDropdown();

    const grupo = this.grupos.find(g => g.id_grupo === idGrupo);
    if (!grupo) return;

    const menu = document.createElement('div');
    menu.className = 'dropdown-menu show';

    menu.innerHTML = `
      <button class="dropdown-item students-item" data-action="alumnos" data-id="${idGrupo}">
        <i class="fa-solid fa-users-viewfinder"></i> Ver Alumnos
      </button>
      ${this.rolActual !== 'LECTURA' ? `
        <div class="dropdown-divider"></div>
        <button class="dropdown-item edit-item" data-action="edit" data-id="${idGrupo}">
          <i class="fa-solid fa-pen"></i> Editar
        </button>
        <button class="dropdown-item delete-item" data-action="delete" data-id="${idGrupo}">
          <i class="fa-solid fa-trash-can"></i> Eliminar
        </button>
      ` : ''}
    `;

    this.elementRef.nativeElement.appendChild(menu);
    this.currentActionDropdown = menu;

    const buttonRect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const menuHeight = menu.offsetHeight || 160; 
    const menuWidth = menu.offsetWidth || 190;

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
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        const itemId = Number(btn.getAttribute('data-id'));
        const item = this.grupos.find(g => g.id_grupo === itemId);

        if (action === 'alumnos' && item) {
          this.router.navigate(['/admin/alumnos'], { queryParams: { generacion: item.id_generacion, grupo: item.id_grupo } });
        }
        if (action === 'edit' && item) this.abrirModalEditar(item);
        if (action === 'delete' && item) this.abrirModalEliminar(item);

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

  // ====================== MÉTODOS EXISTENTES ======================
  abrirModalNuevo() {
    this.modoEdicion = false;
    this.nuevoGrupo = { nombre_grupo: '', turno: 'Vespertino', id_generacion: 0, semestre_actual: 1 };
    this.nombreModalLetra = '-- Selecciona --';
    this.nombreModalGen = '-- Selecciona el ciclo escolar --';
    this.mostrarModal = true;
  }

  abrirModalEditar(grupo: Grupo) {
    this.modoEdicion = true;
    this.nuevoGrupo = { ...grupo, turno: 'Vespertino' }; 
    this.nombreModalLetra = 'Grupo ' + grupo.nombre_grupo;
    this.nombreModalGen = grupo.nombre_gen || '';
    this.mostrarModal = true;
  }

  cerrarModal() { this.mostrarModal = false; }

  guardarGrupo() {
    this.nuevoGrupo.id_generacion = Number(this.nuevoGrupo.id_generacion);
    const peticion = this.modoEdicion 
      ? this.http.put(`${this.apiUrl}/${this.nuevoGrupo.id_grupo}`, this.nuevoGrupo)
      : this.http.post(this.apiUrl, this.nuevoGrupo);

    peticion.subscribe({
      next: () => { this.cargarGrupos(); this.cerrarModal(); },
      error: (err) => this.mostrarAlerta(err.error?.error || "Error en la operación")
    });
  }

  abrirModalEliminar(grupo: Grupo) {
    this.grupoAEliminar = grupo;
    this.mostrarModalEliminar = true;
  }

  cerrarModalEliminar() {
    this.mostrarModalEliminar = false;
    this.grupoAEliminar = null;
  }

  confirmarEliminacion() {
    if (!this.grupoAEliminar?.id_grupo) return;
    this.cargando = true;

    this.http.delete(`${this.apiUrl}/${this.grupoAEliminar.id_grupo}`).subscribe({
      next: () => {
        this.mostrarAlerta(`El Grupo ${this.grupoAEliminar?.nombre_grupo} fue eliminado permanentemente.`);
        this.cargarGrupos();
        this.cerrarModalEliminar();
      },
      error: (err) => {
        this.cargando = false;
        this.cerrarModalEliminar();
        this.mostrarAlerta(err.error?.error || "Error al eliminar el grupo. Puede que tenga alumnos inscritos.");
      }
    });
  }
}