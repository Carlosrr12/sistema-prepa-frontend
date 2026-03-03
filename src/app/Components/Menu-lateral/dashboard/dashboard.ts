import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatCardComponent } from '../../../shared/stat-card/stat-card';
import { StudentCardComponent } from '../../../shared/student-card/student-card';
import { Alumno } from '../../../core/models/alumno.model';
import { DataService } from '../../../core/services/data.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, StatCardComponent, StudentCardComponent],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements OnInit {
  
  alumnosConAdeudo: Alumno[] = []; // Solo los top 5 para las alertas
  
  totalAlumnos: number = 0;
  conAdeudo: number = 0;
  alCorriente: number = 0;
  cargando: boolean = true; // Para mostrar un estado de carga si tu base de datos tarda

  constructor(private dataService: DataService) {}

  ngOnInit() {
    this.cargarResumen();
  }

  cargarResumen() {
    this.dataService.getDatosDashboard().subscribe({
      next: (data) => {
        if (data && data.alumnos) {
          this.procesarMetricas(data.alumnos);
        }
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al conectar con el servidor:', error);
        this.cargando = false;
      }
    });
  }

  private procesarMetricas(alumnos: Alumno[]) {
    // 1. Filtramos solo los activos
    const activos = alumnos.filter(a => a.estatus === 'ACTIVO');
    this.totalAlumnos = activos.length;
    
    // 2. Separamos los deudores
    const deudores = activos.filter(a => a.tieneAdeudo);
    this.conAdeudo = deudores.length;
    
    // 3. Los que van al día
    this.alCorriente = this.totalAlumnos - this.conAdeudo;

    // 4. Tomamos solo los primeros 5 adeudos para el panel de alertas rápido
    this.alumnosConAdeudo = deudores.slice(0, 5);
  }
}