import { Component, OnInit, inject, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router'; // ✅ Importamos ActivatedRoute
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
  private route = inject(ActivatedRoute); // ✅ Inyectamos ActivatedRoute para leer la URL

  private apiUrlGeneraciones = `${environment.apiUrl}/generaciones`;
  private apiUrlCaja = `${environment.apiUrl}/caja/alumnos`;

  alumnos: any[] = [];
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

  // ✅ Variable para guardar la matrícula si venimos desde otra pantalla
  private matriculaPendiente: string | null = null; 

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || '';
    this.cargarGeneraciones();

    // ✅ LEER LA URL AUTOMÁTICAMENTE AL ENTRAR
    this.route.queryParams.subscribe(params => {
      // Soportamos si mandaste ?matricula= o ?buscar=
      const matriculaUrl = params['matricula'] || params['buscar'];
      
      if (matriculaUrl) {
        this.textoBusqueda = matriculaUrl; // Lo ponemos en el buscador visualmente
        this.matriculaPendiente = matriculaUrl; // Lo guardamos para abrir el perfil en cuanto carguen los datos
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
    
    // Limpiamos el grupo
    this.filtroGrupo = '0';
    this.nombreGrupoSeleccionado = '-- Todos los Grupos --';
    
    // ✅ LA SOLUCIÓN: Limpiamos el buscador automáticamente al cambiar o quitar generación
    this.textoBusqueda = ''; 

    this.buscarAlumnos();
  }
  
  seleccionarGrupo(valor: string) {
    this.filtroGrupo = valor;
    this.nombreGrupoSeleccionado = valor === '0' ? '-- Todos los Grupos --' : 'Grupo ' + valor;
    this.dropdownGrupoAbierto = false;
  }

  cargarGeneraciones() {
    this.http.get<any[]>(this.apiUrlGeneraciones).subscribe({
      next: (res: any[]) => {
        this.listaGeneraciones = res.filter((g: any) => g.estado === 'ACTIVA');
        
        // Si hay una matrícula pendiente, actualizamos los selectores visuales al instante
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
          this.alumnos = res;
          
          if (this.filtroGeneracion != 0) {
            const todosLosGrupos = this.alumnos.map(a => a.grupo).filter(g => g && g !== 'S/G');
            this.gruposDinamicos = [...new Set(todosLosGrupos)].sort(); 
          } else {
            this.gruposDinamicos = [];
          }
          
          // ✅ SI HAY UNA MATRÍCULA PENDIENTE EN LA URL, LA ABRIMOS DIRECTAMENTE
          if (this.matriculaPendiente) {
            const alumnoEncontrado = this.alumnos.find(a => a.matricula === this.matriculaPendiente);
            if (alumnoEncontrado) {
              this.alumnoSeleccionado = alumnoEncontrado; // ¡Esto abre el componente RegistrarPagoComponent!
              this.autoSeleccionarSiEsUnico(); // Aseguramos que los filtros de grupo y generación se pinten correctos
            }
            this.matriculaPendiente = null; // Limpiamos para que no vuelva a autoabrir si el usuario hace otra búsqueda
          }

          this.cargando = false;
        },
        error: () => this.cargando = false
      });
  }

  // 🔥 MAGIA APLICADA: Búsqueda inteligente sin importar el orden de las palabras
  get alumnosFiltrados() {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    const terminos = busqueda ? busqueda.split(/\s+/) : [];

    let filtrados = this.alumnos.filter(a => {
      const coincideGrupo = this.filtroGrupo === '0' || a.grupo === this.filtroGrupo;
      
      // Si no hay búsqueda escrita, solo filtramos por grupo
      if (!busqueda) return coincideGrupo;

      // Creamos una cadena con la matrícula y el nombre completo
      const fullString = `${a.matricula || ''} ${a.nombre || ''}`.toLowerCase();
      
      // Verificamos que TODOS los términos escritos estén en la cadena
      const coincideBusqueda = terminos.every(termino => fullString.includes(termino));

      return coincideGrupo && coincideBusqueda;
    });
    
    return filtrados.sort((a, b) => (a.nombre || '').trim().localeCompare((b.nombre || '').trim()));
  }

  cerrarDetalle() {
    this.alumnoSeleccionado = null;
    this.buscarAlumnos(); 
  }

  // ✅ MAGIA APLICADA TAMBIÉN AQUÍ PARA AUTOSELECCIONAR EL CONTEXTO
  autoSeleccionarSiEsUnico() {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    if (!busqueda) return; 

    const terminos = busqueda.split(/\s+/);

    // Filtramos manualmente ignorando el filtro actual de grupo para ver si damos en el clavo
    const filtrados = this.alumnos.filter(a => {
      const fullString = `${a.matricula || ''} ${a.nombre || ''}`.toLowerCase();
      return terminos.every(termino => fullString.includes(termino));
    });

    if (filtrados.length === 1) {
      const alumno = filtrados[0];

      // 1. Autoseleccionar Grupo
      if (alumno.grupo && alumno.grupo !== 'S/G') {
        this.filtroGrupo = alumno.grupo;
        this.nombreGrupoSeleccionado = 'Grupo ' + alumno.grupo;
        
        if (!this.gruposDinamicos.includes(alumno.grupo)) {
          this.gruposDinamicos.push(alumno.grupo);
          this.gruposDinamicos.sort();
        }
      }

      // 2. Autoseleccionar Generación
      if (alumno.generacion_id) {
        this.filtroGeneracion = alumno.generacion_id;
        const genEncontrada = this.listaGeneraciones.find(g => g.id === alumno.generacion_id);
        if (genEncontrada) {
          this.nombreGenSeleccionada = genEncontrada.nombre;
        }
      }
    }
  }
}