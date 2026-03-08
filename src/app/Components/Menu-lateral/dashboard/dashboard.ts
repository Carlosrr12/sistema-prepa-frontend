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
  
  alumnosConAdeudo: any[] = []; // Solo los top 5 para las alertas
  
  totalAlumnos: number = 0;
  conAdeudo: number = 0;
  alCorriente: number = 0;
  cargando: boolean = true; 

  constructor(private dataService: DataService) {}

  ngOnInit() {
    this.cargarResumen();
  }

  cargarResumen() {
    this.cargando = true; // Para que el botón gire cada vez que le das clic
    
    this.dataService.getDatosDashboard().subscribe({
      next: (data: any) => {
        // 🔥 EL CHIVATO: Esto imprimirá en la consola (F12) exactamente lo que manda Flask
        console.log("Datos del Dashboard recibidos:", data);

        // 🛡️ BLINDAJE: Si Flask manda un array directo, lo tomamos. Si manda un objeto {alumnos: []}, también.
        const listaAlumnos = Array.isArray(data) ? data : (data.alumnos || []);
        
        if (listaAlumnos.length > 0) {
          this.procesarMetricas(listaAlumnos);
        } else {
          console.warn("La lista de alumnos llegó vacía.");
        }
        
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al conectar con el servidor:', error);
        this.cargando = false;
      }
    });
  }

  private procesarMetricas(alumnos: any[]) {
    // 1. Filtramos solo los activos
    const activos = alumnos.filter(a => a.estatus === 'ACTIVO');
    this.totalAlumnos = activos.length;
    
    // 2. Separamos los deudores (Blindado por si Flask manda tieneAdeudo o tiene_adeudo)
    const deudores = activos.filter(a => a.tieneAdeudo === true || a.tiene_adeudo === true);
    this.conAdeudo = deudores.length;
    
    // 3. Los que van al día
    this.alCorriente = this.totalAlumnos - this.conAdeudo;

    // 4. Tomamos solo los primeros 5 adeudos para el panel de alertas rápido
    this.alumnosConAdeudo = deudores.slice(0, 5);
  }
}
/* import { Component, OnInit } from '@angular/core';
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
} */