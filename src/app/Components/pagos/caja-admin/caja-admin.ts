import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RegistrarPagoComponent } from '../registrar-pago/registrar-pago';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-caja',
  standalone: true,
  imports: [CommonModule, FormsModule, RegistrarPagoComponent],
  templateUrl: './caja-admin.html',
  styleUrl: './caja-admin.css'
})
export class CajaComponent implements OnInit {

  private http = inject(HttpClient);

  private apiUrlGeneraciones = `${environment.apiUrl}/generaciones`;
  private apiUrlCaja = `${environment.apiUrl}/caja/alumnos`;
  private apiUrlGrupos = `${environment.apiUrl}/grupos`; // 🔥 Para cargar los grupos

  alumnos: any[] = [];
  alumnoSeleccionado: any = null;

  listaGeneraciones: any[] = [];
  listaGrupos: any[] = []; // 🔥 Lista global de grupos

  filtroGeneracion: number = 0;
  filtroGrupo: any = 0; // 🔥 Nuevo filtro de grupo
  textoBusqueda: string = '';

  cargando: boolean = false;

  ngOnInit() {
    this.cargarGeneraciones();
    this.cargarGrupos(); // 🔥 Cargamos grupos al iniciar
  }

  cargarGeneraciones() {
    this.http.get<any[]>(this.apiUrlGeneraciones).subscribe({
      next: (res: any[]) => {
        this.listaGeneraciones = res.filter((g: any) => g.estado === 'ACTIVA');
      },
      error: (err: any) => console.error('Error cargando generaciones', err)
    });
  }

  cargarGrupos() {
    this.http.get<any[]>(this.apiUrlGrupos).subscribe({
      next: (res) => this.listaGrupos = res,
      error: (err) => console.error("Error cargando grupos", err)
    });
  }

  // 🔥 Filtro para mostrar solo los grupos de la generación elegida
  get gruposFiltroMain() {
    if (this.filtroGeneracion == 0) return [];
    return this.listaGrupos.filter(g => g.id_generacion == this.filtroGeneracion);
  }

  buscarAlumnos() {
    if (this.filtroGeneracion === 0) {
      this.alumnos = [];
      return;
    }

    this.cargando = true;
    this.filtroGrupo = 0; // Reseteamos grupo al cambiar generación

    this.http.get<any[]>(`${this.apiUrlCaja}?generacion=${this.filtroGeneracion}`)
      .subscribe({
        next: (res: any[]) => {
          this.alumnos = res.map(a => {
            return {
              ...a,
              tieneAdeudoReal: a.m_pendientes > 0 
            };
          });
          this.cargando = false;
        },
        error: () => this.cargando = false
      });
  }

  get alumnosFiltrados() {
    // 1. Filtro por búsqueda de texto y por grupo
    let filtrados = this.alumnos.filter(a => {
      const busqueda = this.textoBusqueda.toLowerCase().trim();
      const coincideGrupo = this.filtroGrupo == 0 || a.id_grupo == this.filtroGrupo;
      
      if (!busqueda) return coincideGrupo;

      return coincideGrupo && (
        a.nombre.toLowerCase().includes(busqueda) || 
        a.matricula.includes(this.textoBusqueda)
      );
    });

    // 2. 🔥 ORDEN ALFABÉTICO (Asumiendo que el nombre ya viene como Apellido Nombre del backend)
    // Si no viene así, el sort igual los acomoda alfabéticamente
    return filtrados.sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  cerrarDetalle() {
    this.alumnoSeleccionado = null;
    this.buscarAlumnos(); 
  }
}