import { Component, OnInit, inject } from '@angular/core'; // ✅ Núcleo de Angular
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RegistrarPagoComponent } from '../registrar-pago/registrar-pago'; // ✅ Ruta al hijo

@Component({
  selector: 'app-caja',
  standalone: true,
  imports: [CommonModule, FormsModule, RegistrarPagoComponent], // ✅ Integración del hijo
  templateUrl: './caja-admin.html',
  styleUrl: './caja-admin.css'
})
export class CajaComponent implements OnInit {
  private http = inject(HttpClient);
  
  alumnos: any[] = [];
  alumnoSeleccionado: any = null;
  listaGeneraciones: any[] = [];
  
  filtroGeneracion: number = 0;
  textoBusqueda: string = '';
  cargando: boolean = false;

  ngOnInit() {
    this.cargarGeneraciones();
  }

  cargarGeneraciones() {
    this.http.get<any[]>('http://localhost:5000/generaciones').subscribe({
      next: (res: any[]) => this.listaGeneraciones = res.filter((g: any) => g.estado === 'ACTIVA'),
      error: (err: any) => console.error('Error cargando catálogo', err)
    });
  }

  buscarAlumnos() {
    if (this.filtroGeneracion === 0) return;
    this.cargando = true;
    this.http.get<any[]>(`http://localhost:5000/caja/alumnos?generacion=${this.filtroGeneracion}`).subscribe({
      next: (res: any[]) => { this.alumnos = res; this.cargando = false; },
      error: () => this.cargando = false
    });
  }

  get alumnosFiltrados() {
    return this.alumnos.filter(a => {
      const busqueda = this.textoBusqueda.toLowerCase();
      return !this.textoBusqueda || a.nombre.toLowerCase().includes(busqueda) || a.matricula.includes(this.textoBusqueda);
    });
  }

  cerrarDetalle() {
    this.alumnoSeleccionado = null;
    this.buscarAlumnos(); // Refresca tras el cobro
  }
}