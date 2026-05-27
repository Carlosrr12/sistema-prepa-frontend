import { Component, OnInit, inject, HostListener } from '@angular/core';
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

  cargando: boolean = true;
  alumno: any = null;
  historialPagos: any[] = [];
  
  // Variables para el filtro
  semestres: number[] = [];
  semestreActivo: number = 1;
  categoriaActiva: string = 'MENSUALIDAD';
  
  // Control del dropdown
  dropdownSemestreAbierto: boolean = false;

  ngOnInit() {
    this.cargarDatos();
  }

  private getHeaders() {
    return new HttpHeaders({ 'Authorization': `Bearer ${this.auth.obtenerToken()}` });
  }

  @HostListener('document:click')
  cerrarDropdown() {
    this.dropdownSemestreAbierto = false;
  }

  toggleDropdownSemestre(event: Event) {
    event.stopPropagation(); 
    this.dropdownSemestreAbierto = !this.dropdownSemestreAbierto;
  }

  seleccionarSemestre(s: number) {
    this.semestreActivo = s;
    this.dropdownSemestreAbierto = false;
  }

  cargarDatos() {
    this.cargando = true;
    this.http.get<any>(`${environment.apiUrl}/alumnos/portal/mi-estado-cuenta`, { headers: this.getHeaders() })
      .subscribe({
        next: (res) => {
          this.alumno = res.alumno;
          
          const semActual = Number(this.alumno.semestre_actual) || 1;
          this.semestreActivo = semActual;
          this.semestres = Array.from({ length: semActual }, (_, i) => i + 1);
          
          const fechaActual = new Date();
          const mesActual = fechaActual.getMonth(); 
          const diaActual = fechaActual.getDate();

          const pagosMapeados = res.pagos.map((p: any) => {
            let montoCalculado = Number(p.monto ?? 0);
            if (montoCalculado === 0) {
                 if (p.categoria === 'INSCRIPCION') montoCalculado = 400;
                 if (p.categoria === 'MENSUALIDAD') montoCalculado = 450;
            }
            
            const estaPagado = !!(p.fecha_pago && p.fecha_pago !== '');
            let estadoVisual = 'vencido'; 
            
            if (estaPagado || p.es_parcial) {
              estadoVisual = 'pagado';
            } else if (p.categoria === 'MENSUALIDAD') {
              const conceptoUpper = (p.concepto || '').toUpperCase();
              const mesesNombres = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
              const mesDelPago = mesesNombres.findIndex(m => conceptoUpper.includes(m));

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
              semestre_num: p.semestre || (p.concepto ? (p.concepto.match(/(\d+)/) || [])[0] : null)
            };
          });

          // 🔥 LÓGICA CORREGIDA: Filtramos la basura ANTES de sumar los totales
          this.historialPagos = pagosMapeados.filter((p: any) => {
             const semDelCobro = Number(p.semestre_num) || 1;
             
             // 1. Bloquear cobros de semestres que aún no cursa
             if (semDelCobro > semActual) return false;

             // 2. Bloquear MENSUALIDADES futuras del semestre actual (para que no sumen deuda irreal)
             if (p.categoria === 'MENSUALIDAD' && !p.pagado && semDelCobro === semActual) {
                const conceptoUpper = (p.concepto || '').toUpperCase();
                const mesesNombres = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
                const mesDelPago = mesesNombres.findIndex(m => conceptoUpper.includes(m));
                
                // Si el mes del recibo es mayor al mes en el que estamos viviendo hoy, lo destruimos
                if (mesDelPago !== -1 && mesDelPago > mesActual) {
                  return false; 
                }
             }

             return true;
          });

          this.cargando = false;
        },
        error: (err) => {
          console.error('Error cargando datos', err);
          this.cargando = false;
        }
      });
  }

  // Ahora estas sumas serán exactas, porque "this.historialPagos" ya está limpio
  get totalDeuda() {
    return this.historialPagos
      .filter(p => !p.pagado)
      .reduce((sum, p) => {
        const valor = p.es_parcial ? Number(p.restante) : Number(p.monto);
        return sum + valor;
      }, 0);
  }

  deudaPorCategoria(cat: string): number {
    return this.historialPagos
      .filter(p => {
        const noPagado = !p.pagado;
        if (cat === 'EXTRAS') {
          return noPagado && p.categoria !== 'INSCRIPCION' && p.categoria !== 'MENSUALIDAD';
        }
        return noPagado && p.categoria === cat;
      })
      .reduce((sum, p) => {
        const valor = p.es_parcial ? Number(p.restante) : Number(p.monto);
        return sum + valor;
      }, 0);
  }

  // Lista visual simplificada (ya no requiere ocultar cosas porque ya se limpiaron arriba)
  get pagosFiltrados() {
    return this.historialPagos.filter(p => {
      let coincideCategoria = false;
      if (this.categoriaActiva === 'EXTRAS') {
        coincideCategoria = p.categoria !== 'INSCRIPCION' && p.categoria !== 'MENSUALIDAD';
      } else {
        coincideCategoria = p.categoria === this.categoriaActiva;
      }

      const semestreDelPago = p.semestre || p.semestre_num;
      const coincideSemestre = semestreDelPago ? Number(semestreDelPago) === this.semestreActivo : true;

      return coincideCategoria && coincideSemestre;
    });
  }
}