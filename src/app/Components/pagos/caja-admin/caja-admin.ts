import { Component, OnInit, inject, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router'; 
import { RegistrarPagoComponent } from '../registrar-pago/registrar-pago';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-caja',
  standalone: true,
  imports: [CommonModule, FormsModule, RegistrarPagoComponent],
  templateUrl: './caja-admin.html',
  styleUrl: './caja-admin.css'
})
export class CajaComponent implements OnInit {

  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private elementRef = inject(ElementRef); 
  private route = inject(ActivatedRoute); 

  private apiUrlGeneraciones = `${environment.apiUrl}/generaciones`;
  private apiUrlCaja = `${environment.apiUrl}/caja/alumnos`;

  alumnos: any[] = [];
  // 🔥 Optimización 1: Propiedad estática en lugar de Getter
  alumnosFiltrados: any[] = []; 
  
  alumnoSeleccionado: any = null;
  listaGeneraciones: any[] = [];
  gruposDinamicos: string[] = []; 
  
  filtroGeneracion: number = 0;
  filtroGrupo: string = '0'; 
  textoBusqueda: string = '';
  cargando: boolean = false;
  rolActual: string = ''; 

  dropdownGenAbierto: boolean = false;
  dropdownGrupoAbierto: boolean = false;
  nombreGenSeleccionada: string = '-- Selecciona Generación --';
  nombreGrupoSeleccionado: string = '-- Todos los Grupos --';

  private matriculaPendiente: string | null = null; 

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || '';
    this.cargarGeneraciones();

    this.route.queryParams.subscribe(params => {
      const matriculaUrl = params['matricula'] || params['buscar'];
      
      if (matriculaUrl) {
        this.textoBusqueda = matriculaUrl; 
        this.matriculaPendiente = matriculaUrl; 
      }
    });

    this.buscarAlumnos(); 
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.dropdownGenAbierto = false;
      this.dropdownGrupoAbierto = false;
    }
  }

  toggleDropdownGen() {
    this.dropdownGenAbierto = !this.dropdownGenAbierto;
    this.dropdownGrupoAbierto = false;
  }

  toggleDropdownGrupo() {
    if (this.filtroGeneracion === 0 || this.gruposDinamicos.length === 0) return;
    this.dropdownGrupoAbierto = !this.dropdownGrupoAbierto;
    this.dropdownGenAbierto = false;
  }

  seleccionarGeneracion(id: number, nombre: string) {
    this.filtroGeneracion = id;
    this.nombreGenSeleccionada = nombre;
    this.dropdownGenAbierto = false;
    
    this.filtroGrupo = '0';
    this.nombreGrupoSeleccionado = '-- Todos los Grupos --';
    this.textoBusqueda = ''; 

    this.buscarAlumnos();
  }
  
  seleccionarGrupo(valor: string) {
    this.filtroGrupo = valor;
    this.nombreGrupoSeleccionado = valor === '0' ? '-- Todos los Grupos --' : 'Grupo ' + valor;
    this.dropdownGrupoAbierto = false;
    
    // 🔥 Actualizamos filtros manualmente
    this.actualizarFiltros();
  }

  cargarGeneraciones() {
    this.http.get<any[]>(this.apiUrlGeneraciones).subscribe({
      next: (res: any[]) => {
        this.listaGeneraciones = res.filter((g: any) => g.estado === 'ACTIVA');
        
        if (this.matriculaPendiente) {
          this.autoSeleccionarSiEsUnico(); 
        }
      },
      error: (err: any) => console.error('Error cargando generaciones', err)
    });
  }

  buscarAlumnos() {
    this.cargando = true;
    
    let url = this.apiUrlCaja;
    if (this.filtroGeneracion != 0) {
      url += `?generacion=${this.filtroGeneracion}`;
    }

    this.http.get<any[]>(url)
      .subscribe({
        next: (res: any[]) => {
          
          // 🔥 Optimización 2: Calculamos el adeudo UNA sola vez
          this.alumnos = res.map(alumno => {
            return {
              ...alumno,
              esDeudor: this.tieneAdeudo(alumno) 
            };
          });
          
          if (this.filtroGeneracion != 0) {
            const todosLosGrupos = this.alumnos.map(a => a.grupo).filter(g => g && g !== 'S/G');
            this.gruposDinamicos = [...new Set(todosLosGrupos)].sort(); 
          } else {
            this.gruposDinamicos = [];
          }
          
          if (this.matriculaPendiente) {
            const alumnoEncontrado = this.alumnos.find(a => a.matricula === this.matriculaPendiente);
            if (alumnoEncontrado) {
              this.alumnoSeleccionado = alumnoEncontrado; 
              this.autoSeleccionarSiEsUnico(); 
            }
            this.matriculaPendiente = null; 
          }

          // 🔥 Procesamos los filtros justo al descargar
          this.actualizarFiltros();
          this.cargando = false;
        },
        error: () => this.cargando = false
      });
  }

  onBusquedaChange() {
    if (!this.textoBusqueda || this.textoBusqueda.trim() === '') {
      this.filtroGeneracion = 0;
      this.nombreGenSeleccionada = '-- Selecciona Generación --';
      
      this.filtroGrupo = '0';
      this.nombreGrupoSeleccionado = '-- Todos los Grupos --';
      this.gruposDinamicos = [];
      
      this.buscarAlumnos();
    } else {
      // 🔥 Desatamos filtros y autoselección
      this.actualizarFiltros();
      this.autoSeleccionarSiEsUnico();
    }
  }

  limpiarBusqueda() {
    this.textoBusqueda = '';
    this.onBusquedaChange();
  }

  // 🔥 Optimización 1 (El cerebro del rendimiento): Método dedicado para filtrar
  private actualizarFiltros() {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    const terminos = busqueda ? busqueda.split(/\s+/) : [];

    let filtrados = this.alumnos.filter(a => {
      const coincideGrupo = this.filtroGrupo === '0' || a.grupo === this.filtroGrupo;
      
      if (!busqueda) return coincideGrupo;

      const fullString = `${a.matricula || ''} ${a.nombre || ''}`.toLowerCase();
      const coincideBusqueda = terminos.every(termino => fullString.includes(termino));

      return coincideGrupo && coincideBusqueda;
    });
    
    this.alumnosFiltrados = filtrados.sort((a, b) => {
      const esBajaA = (a.estatus === 'BAJA' || a.estatus === 'SUSPENDIDO') ? 1 : 0;
      const esBajaB = (b.estatus === 'BAJA' || b.estatus === 'SUSPENDIDO') ? 1 : 0;

      if (esBajaA !== esBajaB) {
        return esBajaA - esBajaB; 
      }
      
      return (a.nombre || '').trim().localeCompare((b.nombre || '').trim());
    });
  }

  cerrarDetalle() {
    this.alumnoSeleccionado = null;
    this.buscarAlumnos(); 
  }

  autoSeleccionarSiEsUnico() {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    if (!busqueda) return; 

    const terminos = busqueda.split(/\s+/);

    const filtrados = this.alumnos.filter(a => {
      const fullString = `${a.matricula || ''} ${a.nombre || ''}`.toLowerCase();
      return terminos.every(termino => fullString.includes(termino));
    });

    if (filtrados.length === 1) {
      const alumno = filtrados[0];

      if (alumno.grupo && alumno.grupo !== 'S/G') {
        this.filtroGrupo = alumno.grupo;
        this.nombreGrupoSeleccionado = 'Grupo ' + alumno.grupo;
        
        if (!this.gruposDinamicos.includes(alumno.grupo)) {
          this.gruposDinamicos.push(alumno.grupo);
          this.gruposDinamicos.sort();
        }
      }

      if (alumno.generacion_id) {
        this.filtroGeneracion = alumno.generacion_id;
        const genEncontrada = this.listaGeneraciones.find(g => g.id === alumno.generacion_id);
        if (genEncontrada) {
          this.nombreGenSeleccionada = genEncontrada.nombre;
        }
      }
      // Re-sincronizamos
      this.actualizarFiltros();
    }
  }

  tieneAdeudo(alumno: any): boolean {
    if (alumno.tiene_adeudo === true || alumno.tiene_adeudo === 'true') return true;
    return Number(alumno.tiene_adeudo) > 0;
  }

  descargarAvisoAdeudo(matricula: string, event: Event) {
    event.stopPropagation(); 
    window.open(`${environment.apiUrl}/reportes/adeudo/${matricula}?jwt=${this.auth.obtenerToken()}`, '_blank');  
  }
}