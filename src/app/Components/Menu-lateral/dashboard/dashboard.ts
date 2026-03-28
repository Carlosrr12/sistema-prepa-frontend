import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router'; // 🔥 Importamos el Router para navegar
import { StatCardComponent } from '../../../shared/stat-card/stat-card';
import { environment } from '../../../../environments/environment';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, StatCardComponent], 
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements OnInit {
  
  private http = inject(HttpClient);
  private router = inject(Router); // 🔥 Inyectamos el Router
  private apiUrl = `${environment.apiUrl}/dashboard/admin`;

  totalAlumnos: number = 0;
  conAdeudo: number = 0;
  alCorriente: number = 0;
  
  resumenGeneraciones: any[] = []; // 🔥 Cambiamos a Generaciones
  totalGeneraciones: number = 0;
  
  cargando: boolean = true; 
  chart: any; 

  ngOnInit() {
    this.cargarResumen();
  }

  cargarResumen() {
    this.cargando = true; 
    
    this.http.get<any>(this.apiUrl).subscribe({
      next: (data: any) => {
        const listaAlumnos = data.alumnos || [];
        const listaGeneraciones = data.generaciones || [];
        
        this.procesarMetricas(listaAlumnos);
        this.procesarAcademico(listaGeneraciones);
        
        const mesesPorDefecto = ['Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar'];
        const datosGrafica = data.grafica || {};
        
        const etiquetas = (datosGrafica.labels && datosGrafica.labels.length > 0) ? datosGrafica.labels : mesesPorDefecto;
        const valores = (datosGrafica.ingresos && datosGrafica.ingresos.length > 0) ? datosGrafica.ingresos : [0, 0, 0, 0, 0, 0];

        this.renderizarGrafica(etiquetas, valores);
        
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al conectar con el servidor:', error);
        this.cargando = false;
      }
    });
  }

  private procesarMetricas(alumnos: any[]) {
    const activos = alumnos.filter(a => a.estatus === 'ACTIVO');
    this.totalAlumnos = activos.length;
    
    const deudores = activos.filter(a => a.tieneAdeudo === true || a.tiene_adeudo === true);
    this.conAdeudo = deudores.length;
    
    this.alCorriente = this.totalAlumnos - this.conAdeudo;
  }

  private procesarAcademico(generaciones: any[]) {
    this.totalGeneraciones = generaciones.length;
    this.resumenGeneraciones = generaciones; // 🔥 Llenamos solo las generaciones
  }

  // 🔥 Función para ir a alumnos al dar clic
  irAModuloAlumnos() {
    this.router.navigate(['/admin/alumnos']);
  }

  renderizarGrafica(etiquetas: string[], valores: number[]) {
    const canvas = document.getElementById('ingresosChart') as HTMLCanvasElement;
    if (!canvas) return;

    if (this.chart) {
      this.chart.destroy();
    }

    this.chart = new Chart(canvas, {
      type: 'bar', 
      data: {
        labels: etiquetas, 
        datasets: [{
          label: 'Ingresos Cobrados ($ MXN)',
          data: valores, 
          backgroundColor: '#3b82f6', 
          borderRadius: 6, 
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false } 
        },
        scales: {
          y: { 
            beginAtZero: true,
            suggestedMax: 25000, 
            ticks: {
              stepSize: 5000, 
              callback: function(value) {
                return '$' + value.toLocaleString();
              }
            },
            grid: { color: '#f1f5f9' }
          },
          x: {
            grid: { display: false } 
          }
        }
      }
    });
  }
}