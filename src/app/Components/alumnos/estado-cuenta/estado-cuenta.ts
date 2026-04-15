import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-estado-cuenta',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './estado-cuenta.html',
  styleUrls: ['./estado-cuenta.css']
})
export class EstadoCuentaComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  // Estados de carga y datos
  cargando: boolean = true;
  alumno: any = null;
  historialPagos: any[] = [];
  
  // Configuración de filtros
  semestres = [1, 2, 3, 4, 5, 6];
  semestreActivo: number = 1;
  categoriaActiva: string = 'MENSUALIDAD';

  ngOnInit() {
    this.cargarDatos();
  }

  private getHeaders() {
    return new HttpHeaders({ 'Authorization': `Bearer ${this.auth.obtenerToken()}` });
  }

  cargarDatos() {
    this.cargando = true;
    this.http.get<any>(`${environment.apiUrl}/alumnos/portal/mi-estado-cuenta`, { headers: this.getHeaders() })
      .subscribe({
        next: (res) => {
          this.alumno = res.alumno;
          // Por defecto abrimos el semestre que el alumno está cursando actualmente
          this.semestreActivo = this.alumno.semestre_actual || 1;
          
          const fechaActual = new Date();
          const mesActual = fechaActual.getMonth(); 
          const diaActual = fechaActual.getDate();

          // 1. PROCESAMIENTO DE DATOS (Mapeo de montos y estados visuales)
          this.historialPagos = res.pagos.map((p: any) => {
            // Convertir monto a número y aplicar deudores por defecto si vienen en 0
            let montoCalculado = Number(p.monto ?? 0);
            if (montoCalculado === 0) {
                 if (p.categoria === 'INSCRIPCION') montoCalculado = 400;
                 if (p.categoria === 'MENSUALIDAD') montoCalculado = 450;
            }
            
            const estaPagado = !!(p.fecha_pago && p.fecha_pago !== '');
            
            // Lógica de semáforo (Verde, Amarillo, Rojo)
            let estadoVisual = 'vencido'; 
            
            if (estaPagado || p.es_parcial) {
              estadoVisual = 'pagado';
            } else if (p.categoria === 'MENSUALIDAD') {
              const conceptoUpper = (p.concepto || '').toUpperCase();
              const mesesNombres = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
              const mesDelPago = mesesNombres.findIndex(m => conceptoUpper.includes(m));

              // Si es el mes actual, aplicamos regla de los 5 días
              if (mesDelPago === mesActual) {
                estadoVisual = (diaActual <= 5) ? 'pendiente' : 'vencido';
              } else if (mesDelPago < mesActual) {
                estadoVisual = 'vencido'; 
              }
            }

            return {
              ...p,
              pagado: estaPagado,
              monto: montoCalculado,
              estado_ui: estadoVisual,
              // Extraer número de semestre del concepto o del campo semestre
              semestre_num: p.semestre || (p.concepto ? (p.concepto.match(/(\d+)/) || [])[0] : null)
            };
          });

          this.cargando = false;
        },
        error: (err) => {
          console.error('Error cargando datos del servidor', err);
          this.cargando = false;
        }
      });
  }

  // ==========================================================
  // CÁLCULOS PARA LAS TARJETAS DE RESUMEN (TOTALES)
  // ==========================================================
  
  // Suma total de deudas (lo que no está pagado)
  get totalDeuda() {
    return this.historialPagos
      .filter(p => !p.pagado)
      .reduce((sum, p) => {
        const valor = p.es_parcial ? Number(p.restante) : Number(p.monto);
        return sum + valor;
      }, 0);
  }

  // Suma de deuda filtrada por la cajita de arriba (Inscripción, Mensualidad, Extras)
  deudaPorCategoria(cat: string): number {
    return this.historialPagos
      .filter(p => {
        const noPagado = !p.pagado;
        if (cat === 'EXTRAS') {
          // Engloba todo lo que no sea inscripción ni mensualidad
          return noPagado && p.categoria !== 'INSCRIPCION' && p.categoria !== 'MENSUALIDAD';
        }
        return noPagado && p.categoria === cat;
      })
      .reduce((sum, p) => {
        const valor = p.es_parcial ? Number(p.restante) : Number(p.monto);
        return sum + valor;
      }, 0);
  }

  // ==========================================================
  // 🔥 FILTRO INTELIGENTE PARA LA LISTA DE TRANSACCIONES
  // ==========================================================
  get pagosFiltrados() {
    const fechaActual = new Date();
    const mesActual = fechaActual.getMonth();

    return this.historialPagos.filter(p => {
      // 1. Filtrar por Categoría Seleccionada
      let coincideCategoria = false;
      if (this.categoriaActiva === 'EXTRAS') {
        coincideCategoria = p.categoria !== 'INSCRIPCION' && p.categoria !== 'MENSUALIDAD';
      } else {
        coincideCategoria = p.categoria === this.categoriaActiva;
      }

      // 2. Filtrar por Semestre Seleccionado
      const semestreDelPago = p.semestre || p.semestre_num;
      const coincideSemestre = semestreDelPago ? Number(semestreDelPago) === this.semestreActivo : true;

      // 3. Lógica de Visibilidad (Ocultar meses futuros solo en el semestre que cursa actualmente)
      let esVisible = true;
      const esSemestreEnCurso = Number(this.semestreActivo) === Number(this.alumno?.semestre_actual);

      if (p.categoria === 'MENSUALIDAD' && !p.pagado && esSemestreEnCurso) {
        const conceptoUpper = (p.concepto || '').toUpperCase();
        const mesesNombres = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
        const mesDelPago = mesesNombres.findIndex(m => conceptoUpper.includes(m));
        
        // Si el mes del recibo es mayor al mes del reloj actual, lo ocultamos para no asustar al alumno
        if (mesDelPago !== -1 && mesDelPago > mesActual) {
          esVisible = false;
        }
      }

      return coincideCategoria && coincideSemestre && esVisible;
    });
  }
}