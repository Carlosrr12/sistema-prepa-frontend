import { Component, OnInit, inject } from '@angular/core'; 
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RegistrarPagoComponent } from '../registrar-pago/registrar-pago'; 
// ✅ 1. IMPORTACIÓN DEL ENTORNO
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
  
  // ✅ 2. DEFINICIÓN DE RUTAS USANDO EL ENVIRONMENT
  // Centralizamos las rutas para que apunten a tu Flask en MySQL
  private apiUrlGeneraciones = `${environment.apiUrl}/generaciones`;
  private apiUrlCaja = `${environment.apiUrl}/caja/alumnos`;

  alumnos: any[] = [];
  alumnoSeleccionado: any = null;
  listaGeneraciones: any[] = [];
  
  filtroGeneracion: number = 0;
  textoBusqueda: string = '';
  cargando: boolean = false;

  ngOnInit() {
    this.cargarGeneraciones();
  }

  // ✅ 3. CARGA DE CATÁLOGOS USANDO LA RUTA DINÁMICA
  cargarGeneraciones() {
    this.http.get<any[]>(this.apiUrlGeneraciones).subscribe({
      next: (res: any[]) => {
        this.listaGeneraciones = res.filter((g: any) => g.estado === 'ACTIVA');
      },
      error: (err: any) => console.error('Error cargando catálogo', err)
    });
  }

  // ✅ 4. BÚSQUEDA DE ALUMNOS CON PARÁMETROS DINÁMICOS
  buscarAlumnos() {
    if (this.filtroGeneracion === 0) return;
    this.cargando = true;
    
    // Usamos la URL del environment construida arriba
    this.http.get<any[]>(`${this.apiUrlCaja}?generacion=${this.filtroGeneracion}`).subscribe({
      next: (res: any[]) => { 
        this.alumnos = res; 
        this.cargando = false; 
      },
      error: () => this.cargando = false
    });
  }

  get alumnosFiltrados() {
    return this.alumnos.filter(a => {
      const busqueda = this.textoBusqueda.toLowerCase();
      return !this.textoBusqueda || 
             a.nombre.toLowerCase().includes(busqueda) || 
             a.matricula.includes(this.textoBusqueda);
    });
  }

  cerrarDetalle() {
    this.alumnoSeleccionado = null;
    this.buscarAlumnos(); // Refresca tras el cobro para actualizar estatus de adeudos
  }
}