import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';

export interface GrupoCiclo {
  id_grupo?: number; 
  id_generacion?: number;
  nombre_generacion: string;
  nombre_grupo: string;     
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
  private apiUrl = `${environment.apiUrl}/generaciones-grupos`;

  listaGrupos: GrupoCiclo[] = [];
  textoBusqueda: string = '';
  filtroGrupo: string = ''; // ✅ Nuevo filtro específico para grupos
  
  mostrarModal: boolean = false;
  modoEdicion: boolean = false;
  cargando: boolean = true;
  
  nuevoRegistro: GrupoCiclo = {
    nombre_generacion: '', nombre_grupo: 'A', fecha_inicio: '', fecha_fin: '', estado: 'ACTIVA'
  };

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.cargando = true;
    this.http.get<GrupoCiclo[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.listaGrupos = data;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar datos', err);
        this.cargando = false;
      }
    });
  }

  // ✅ Filtro doble (Texto + Select de Grupo)
  get datosFiltrados() {
    let filtrados = this.listaGrupos;

    // Filtro Exacto por A o B
    if (this.filtroGrupo) {
      filtrados = filtrados.filter(g => g.nombre_grupo === this.filtroGrupo);
    }

    // Filtro por texto (Ciclo o estado)
    if (this.textoBusqueda) {
      const busqueda = this.textoBusqueda.toLowerCase();
      filtrados = filtrados.filter(g => 
        g.nombre_generacion.toLowerCase().includes(busqueda) ||
        g.estado.toLowerCase().includes(busqueda)
      );
    }

    return filtrados;
  }

  // ✅ Validación estricta: Todos los campos deben estar llenos
  get formularioValido(): boolean {
    return !!(
      this.nuevoRegistro.nombre_generacion?.trim() &&
      this.nuevoRegistro.nombre_grupo?.trim() &&
      this.nuevoRegistro.fecha_inicio &&
      this.nuevoRegistro.fecha_fin
    );
  }

  abrirModalNuevo() {
    this.modoEdicion = false;
    // Forzamos que por defecto sea 'A'
    this.nuevoRegistro = { nombre_generacion: '', nombre_grupo: 'A', fecha_inicio: '', fecha_fin: '', estado: 'ACTIVA' };
    this.mostrarModal = true;
  }

  abrirModalEditar(item: GrupoCiclo) {
    this.modoEdicion = true;
    this.nuevoRegistro = { ...item }; 
    this.mostrarModal = true;
  }

  cerrarModal() { 
    this.mostrarModal = false; 
  }

  guardarRegistro() {
    if (!this.formularioValido) return; // Doble candado de seguridad

    if (this.modoEdicion && this.nuevoRegistro.id_grupo) {
      this.http.put(`${this.apiUrl}/${this.nuevoRegistro.id_grupo}`, this.nuevoRegistro).subscribe({
        next: () => { this.cargarDatos(); this.cerrarModal(); },
        error: (err) => console.error('Error al actualizar', err)
      });
    } else {
      this.http.post(this.apiUrl, this.nuevoRegistro).subscribe({
        next: () => { this.cargarDatos(); this.cerrarModal(); },
        error: (err) => console.error('Error al guardar', err)
      });
    }
  }

  cambiarEstado(item: GrupoCiclo) {
    const nuevoEstado = item.estado === 'ACTIVA' ? 'CERRADA' : 'ACTIVA';
    const payload = { ...item, estado: nuevoEstado };

    this.http.put(`${this.apiUrl}/${item.id_grupo}`, payload).subscribe({
      next: () => this.cargarDatos(),
      error: (err) => console.error('Error al cambiar estado', err)
    });
  }
}
/* import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
// ✅ 1. Importación de variables de entorno
import { environment } from '../../../../environments/environment';

export interface Generacion {
  id?: number; 
  nombre: string;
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
  
  // ✅ 2. Uso de environment para la URL base
  private apiUrl = `${environment.apiUrl}/generaciones`;

  generaciones: Generacion[] = [];
  textoBusqueda: string = '';
  mostrarModal: boolean = false;
  modoEdicion: boolean = false;
  cargando: boolean = true;
  
  nuevaGeneracion: Generacion = {
    nombre: '', fecha_inicio: '', fecha_fin: '', estado: 'ACTIVA'
  };

  ngOnInit() {
    this.cargarGeneraciones();
  }

  cargarGeneraciones() {
    this.cargando = true;
    this.http.get<Generacion[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.generaciones = data;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar generaciones', err);
        this.cargando = false;
      }
    });
  }

  get generacionesFiltradas() {
    if (!this.textoBusqueda) return this.generaciones;
    return this.generaciones.filter(gen => 
      gen.nombre.toLowerCase().includes(this.textoBusqueda.toLowerCase()) ||
      gen.estado.toLowerCase().includes(this.textoBusqueda.toLowerCase())
    );
  }

  abrirModalNuevo() {
    this.modoEdicion = false;
    this.nuevaGeneracion = { nombre: '', fecha_inicio: '', fecha_fin: '', estado: 'ACTIVA' };
    this.mostrarModal = true;
  }

  abrirModalEditar(gen: Generacion) {
    this.modoEdicion = true;
    // Creamos una copia para no modificar la tabla antes de guardar
    this.nuevaGeneracion = { ...gen }; 
    this.mostrarModal = true;
  }

  cerrarModal() { 
    this.mostrarModal = false; 
  }

  // ✅ 3. Guardado con rutas reales de Flask (POST y PUT)
  guardarGeneracion() {
    if (this.modoEdicion && this.nuevaGeneracion.id) {
      // ✅ Ruta PUT real: /generaciones/<id>
      this.http.put(`${this.apiUrl}/${this.nuevaGeneracion.id}`, this.nuevaGeneracion).subscribe({
        next: () => {
          this.cargarGeneraciones();
          this.cerrarModal();
        },
        error: (err) => console.error('Error al actualizar', err)
      });
    } else {
      // Ruta POST real: /generaciones
      this.http.post(this.apiUrl, this.nuevaGeneracion).subscribe({
        next: () => {
          this.cargarGeneraciones();
          this.cerrarModal();
        },
        error: (err) => console.error('Error al guardar', err)
      });
    }
  }

  // ✅ 4. Cambio de estado real usando la ruta PUT
  cambiarEstado(gen: Generacion) {
    const nuevoEstado = gen.estado === 'ACTIVA' ? 'CERRADA' : 'ACTIVA';
    
    // Aprovechamos la ruta de actualización para cambiar solo el estado
    const payload = { ...gen, estado: nuevoEstado };

    this.http.put(`${this.apiUrl}/${gen.id}`, payload).subscribe({
      next: () => {
        this.cargarGeneraciones(); // Recargamos para ver el cambio reflejado
      },
      error: (err) => console.error('Error al cambiar estado', err)
    });
  }
}
 */
