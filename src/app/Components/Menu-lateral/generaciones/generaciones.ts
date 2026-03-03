import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';

// ✅ Adaptado exactamente a lo que devuelve tu Flask (id en vez de id_generacion)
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
  private apiUrl = 'http://localhost:5000/generaciones'; // Tu ruta de Flask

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

  // ✅ 1. Llamada GET a Flask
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
    this.nuevaGeneracion = { ...gen }; 
    this.mostrarModal = true;
  }

  cerrarModal() { 
    this.mostrarModal = false; 
  }

  // ✅ 2. Llamada POST / PUT a Flask
  guardarGeneracion() {
    if (this.modoEdicion) {
      // Falta la ruta PUT en tu Flask, por ahora lo simulamos en el frontend:
      const index = this.generaciones.findIndex(g => g.id === this.nuevaGeneracion.id);
      if (index !== -1) this.generaciones[index] = { ...this.nuevaGeneracion };
      this.cerrarModal();
      alert("Para que la edición sea permanente, necesitamos agregar la ruta PUT en Flask.");
    } else {
      // Hace el POST a tu ruta registrar_generacion() en Flask
      this.http.post(this.apiUrl, this.nuevaGeneracion).subscribe({
        next: (response) => {
          this.cargarGeneraciones(); // Recargamos la tabla para ver la nueva
          this.cerrarModal();
        },
        error: (err) => console.error('Error al guardar', err)
      });
    }
  }

  cambiarEstado(gen: Generacion) {
    const nuevoEstado = gen.estado === 'ACTIVA' ? 'CERRADA' : 'ACTIVA';
    // Simulamos el cambio en frontend (Falta ruta PUT estado en Flask)
    gen.estado = nuevoEstado;
    alert(`Estado cambiado a ${nuevoEstado}. Requiere ruta en Flask para guardarse en BD.`);
  }
}