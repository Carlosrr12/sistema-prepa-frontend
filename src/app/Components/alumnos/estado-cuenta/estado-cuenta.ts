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
  isAnimating: boolean = true; // <-- Nueva variable para la animación
  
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

  // 🔥 Función para cambiar de categoría con animación
  cambiarCategoria(cat: string) {
    if (this.categoriaActiva !== cat) {
      this.categoriaActiva = cat;
      this.isAnimating = false; // Apagamos la animación
      setTimeout(() => {
        this.isAnimating = true; // La volvemos a encender casi al instante
      }, 10);
    }
  }

  // 🔥 Función para abreviar "1ra Oportunidad" a "1RA OP."
  abreviarOportunidad(op: string): string {
    if (!op) return '';
    const mapa: any = {
      '1ra Oportunidad': '1RA OP.',
      '2da Oportunidad': '2DA OP.',
      '3ra Oportunidad': '3RA OP.'
    };
    return mapa[op] || op.toUpperCase();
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
            
            // 🔥 CORRECCIÓN: Respetamos el estado REAL que manda la base de datos
            const estaPagado = p.pagado === true;
            const esAbono = p.es_parcial === true;
            
            let estadoVisual = 'vencido'; 
            
            if (estaPagado) {
              estadoVisual = 'pagado';
            } else if (esAbono) {
              estadoVisual = 'parcial'; // <-- Le damos su propio estado visual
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
              es_parcial: esAbono,
              monto: montoCalculado,
              restante: Number(p.restante || 0), // Forzamos a que sea un número válido
              estado_ui: estadoVisual,
              semestre_num: p.semestre || (p.concepto ? (p.concepto.match(/(\d+)/) || [])[0] : null)
            };
          });

          this.historialPagos = pagosMapeados.filter((p: any) => {
             const semDelCobro = Number(p.semestre_num) || 1;
             if (semDelCobro > semActual) return false;

             if (p.categoria === 'MENSUALIDAD' && !p.pagado && semDelCobro === semActual) {
                const conceptoUpper = (p.concepto || '').toUpperCase();
                const mesesNombres = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
                const mesDelPago = mesesNombres.findIndex(m => conceptoUpper.includes(m));
                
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