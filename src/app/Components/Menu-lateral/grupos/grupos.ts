import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
// ✅ 1. IMPORTACIÓN DEL ENTORNO
import { environment } from '../../../../environments/environment';

export interface Grupo {
  id_grupo?: number;
  nombre_grupo: string;
  turno: 'Matutino' | 'Vespertino';
  id_generacion: number;
  nombre_gen?: string; 
  total_alumnos?: number; 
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

  // ✅ 2. ASIGNACIÓN DINÁMICA DE URLS
  // Centralizamos las rutas usando environment.apiUrl
  private apiUrl = `${environment.apiUrl}/grupos`; 
  private apiGen = `${environment.apiUrl}/generaciones`; 

  grupos: Grupo[] = [];
  generacionesDisponibles: any[] = []; 
  
  textoBusqueda: string = '';
  filtroGeneracion: number = 0;
  filtroLetra: string = '';

  mostrarModal: boolean = false;
  modoEdicion: boolean = false;
  cargando: boolean = true;
  mensajeAlerta: string = '';

  nuevoGrupo: Grupo = {
    nombre_grupo: '', 
    turno: 'Vespertino', 
    id_generacion: 0
  };

  ngOnInit() {
    this.cargarGrupos();
    this.cargarGeneraciones();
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
      error: (err) => {
        console.error('Error al conectar con Flask:', err);
        this.cargando = false;
      }
    });
  }

  cargarGeneraciones() {
    // ✅ Usamos la variable centralizada apiGen
    this.http.get<any[]>(this.apiGen).subscribe({
      next: (data) => {
        this.generacionesDisponibles = data.filter(g => g.estado === 'ACTIVA');
      },
      error: (err) => console.error('Error al cargar generaciones', err)
    });
  }

  get gruposFiltrados() {
    return this.grupos.filter(g => {
      const busqueda = this.textoBusqueda.toLowerCase();
      
      const coincideBusqueda = !this.textoBusqueda || 
                               g.nombre_grupo.toLowerCase().includes(busqueda) ||
                               (g.nombre_gen && g.nombre_gen.toLowerCase().includes(busqueda));
      
      const coincideGen = this.filtroGeneracion == 0 || 
                          g.id_generacion == this.filtroGeneracion;
      
      const coincideLetra = !this.filtroLetra || 
                            g.nombre_grupo.toUpperCase() === this.filtroLetra;

      return coincideBusqueda && coincideGen && coincideLetra;
    });
  }

  abrirModalNuevo() {
    this.modoEdicion = false;
    this.nuevoGrupo = { nombre_grupo: '', turno: 'Vespertino', id_generacion: 0 };
    this.mensajeAlerta = ''; 
    this.mostrarModal = true;
  }

  abrirModalEditar(grupo: Grupo) {
    this.modoEdicion = true;
    this.nuevoGrupo = { ...grupo }; 
    this.mensajeAlerta = ''; 
    this.mostrarModal = true;
  }

  cerrarModal() { 
    this.mostrarModal = false; 
    this.mensajeAlerta = '';
  }

  guardarGrupo() {
    this.nuevoGrupo.id_generacion = Number(this.nuevoGrupo.id_generacion);

    if (!this.nuevoGrupo.nombre_grupo || this.nuevoGrupo.id_generacion === 0) {
      this.mostrarAlerta("Por favor, selecciona una Letra y una Generación.");
      return;
    }

    if (this.modoEdicion) {
      // ✅ PUT dinámico
      this.http.put(`${this.apiUrl}/${this.nuevoGrupo.id_grupo}`, this.nuevoGrupo).subscribe({
        next: () => {
          this.cargarGrupos();
          this.cerrarModal();
        },
        error: (err) => {
          const errorMsg = err.error?.error || "Error al actualizar el grupo";
          this.mostrarAlerta(errorMsg);
        }
      });
    } else {
      // ✅ POST dinámico
      this.http.post(this.apiUrl, this.nuevoGrupo).subscribe({
        next: () => {
          this.cargarGrupos();
          this.cerrarModal();
        },
        error: (err) => {
          const errorMsg = err.error?.error || "Error al crear el grupo";
          this.mostrarAlerta(errorMsg);
        }
      });
    }
  }
}