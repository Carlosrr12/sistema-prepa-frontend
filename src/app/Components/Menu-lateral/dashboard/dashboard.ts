import { Component, OnInit, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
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
export class DashboardComponent implements OnInit, OnDestroy {

  private http = inject(HttpClient);
  private router = inject(Router);

  private apiUrl = `${environment.apiUrl}/dashboard/admin`;

  totalAlumnos = 0;
  conAdeudo = 0;
  alCorriente = 0;

  resumenGeneraciones: any[] = [];
  totalGeneraciones = 0;

  cargando = true;

  chart: any;

  private labelsChart: string[] = [];
  private dataChart: number[] = [];

  private observer!: MutationObserver;

  ngOnInit() {

    this.cargarResumen();

    // 👇 Detectar cambio de tema automáticamente
    this.observer = new MutationObserver(() => {
      if (this.chart) {
        setTimeout(() => {
          this.renderizarGrafica(this.labelsChart, this.dataChart);
        }, 100); 
      }
    });

    this.observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'] 
    });

  }

  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  cargarResumen() {

    this.cargando = true;

    this.http.get<any>(this.apiUrl).subscribe({

      next: (data) => {

        const alumnos = data.alumnos || [];
        const generaciones = data.generaciones || [];

        this.procesarMetricas(alumnos);
        this.procesarAcademico(generaciones);

        const grafica = data.grafica || {};

        this.labelsChart = grafica.labels?.length
          ? grafica.labels
          : ['Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar'];

        this.dataChart = grafica.ingresos?.length
          ? grafica.ingresos.map((val: any) => {
              if (typeof val === 'string') {
                return Number(val.replace(/[^0-9.-]+/g, ''));
              }
              return val;
            })
          : [0,0,0,0,0,0];

        setTimeout(() => {
          this.renderizarGrafica(this.labelsChart, this.dataChart);
        }, 150);

        this.cargando = false;

      },

      error: (err) => {
        console.error('Error dashboard:', err);
        this.cargando = false;
      }

    });

  }

  private procesarMetricas(alumnos:any[]) {

    const activos = alumnos.filter(a => a.estatus === 'ACTIVO');

    this.totalAlumnos = activos.length;

    const deudores = activos.filter(
      a => a.tieneAdeudo === true || a.tiene_adeudo === true
    );

    this.conAdeudo = deudores.length;

    this.alCorriente = this.totalAlumnos - this.conAdeudo;

  }

  private procesarAcademico(generaciones:any[]) {

    this.totalGeneraciones = generaciones.length;
    this.resumenGeneraciones = generaciones;

  }

  irAGeneracionEspecifica(nombreGen:string) {

    this.router.navigate(
      ['/admin/generaciones'],
      { queryParams:{ buscar:nombreGen } }
    );

  }

  renderizarGrafica(labels:string[], data:number[]) {

    const canvas = document.getElementById('ingresosChart') as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (this.chart) {
      this.chart.destroy();
    }

    const styles = getComputedStyle(document.documentElement);

    let textColor = styles.getPropertyValue('--text-main').trim();
    let gridColor = styles.getPropertyValue('--border-color').trim();

    if (!textColor) textColor = '#94a3b8';
    if (!gridColor) gridColor = 'rgba(148,163,184,0.2)';

    const gradient = ctx.createLinearGradient(0,0,0,300);
    gradient.addColorStop(0,'rgba(59,130,246,0.9)');
    gradient.addColorStop(1,'rgba(59,130,246,0.35)');

    // 🔥 FIX: Creamos una lista de colores inteligente
    // Si el valor es mayor a 0, le pone tu gradiente azul. Si es 0, lo hace transparente.
    const backgroundColors = data.map(valor => valor > 0 ? gradient : 'transparent');

    this.chart = new Chart(ctx,{

      type:'bar',

      data:{
        labels,
        datasets:[{
          label:'Ingresos cobrados',
          data,
          backgroundColor: backgroundColors, // 🔥 Se aplica aquí la lista inteligente
          borderRadius: 10,
          borderSkipped: false,
          minBarLength: 5 
        }]
      },

      options:{
        responsive:true,
        maintainAspectRatio:false,

        plugins:{
          legend:{ display:false },
          tooltip: {
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(context.parsed.y);
                }
                return label;
              }
            }
          }
        },

        scales:{

          y:{
            beginAtZero:true,
            grace: '10%', 
            ticks:{
              color:textColor,
              callback: function(value: any) {
                return new Intl.NumberFormat('es-MX', {
                  style: 'currency',
                  currency: 'MXN',
                  minimumFractionDigits: 0
                }).format(value);
              }
            },
            grid:{
              color:gridColor
            },
            border: {
              display: false 
            }
          },

          x:{
            ticks:{
              color:textColor
            },
            grid:{
              display:false
            },
            border: {
              display: false
            }
          }

        }

      }

    });

  }

}