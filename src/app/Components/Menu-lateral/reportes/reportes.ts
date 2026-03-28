import { Component, OnInit, HostListener } from '@angular/core'; 
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { HttpClient } from '@angular/common/http'; 
import { environment } from '../../../../environments/environment'; 

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule], 
  templateUrl: './reportes.html',
  styleUrl: './reportes.css',
})
export class Reportes implements OnInit { 
  generaciones: any[] = [];
  grupos: any[] = [];
  semestres: string[] = ['1', '2', '3', '4', '5', '6'];

  fechaInicio: string = '';
  fechaFin: string = '';
  
  // Filtros Deudores
  idGeneracion: string = '';
  nombreGenDeudas: string = 'Seleccione...';
  idGrupo: string = '';
  semestreDeudas: string = '';

  // Filtros Al Corriente
  genCorriente: string = '';
  nombreGenCorriente: string = 'Seleccione...';
  grupoCorriente: string = '';
  semestreCorriente: string = '';

  // Control de Dropdowns (Guarda el nombre del menú que está abierto)
  dropdownAbierto: string | null = null;

  ingresosHoy: number = 0;
  ingresosMes: number = 0;

  mensajeError: string = '';
  timeoutError: any;

  private apiUrl = `${environment.apiUrl}/reportes`;
  private apiCatalogos = environment.apiUrl; 

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.cargarCatalogos();
    this.setearMesActual(); 
    this.cargarDashboard(); 
  }

  // ✅ Cierra cualquier menú si haces clic afuera
  @HostListener('document:click', ['$event'])
  cerrarDropdowns(event: Event) {
    this.dropdownAbierto = null;
  } 

  toggleDropdown(menu: string, event: Event) {
    event.stopPropagation();
    this.dropdownAbierto = this.dropdownAbierto === menu ? null : menu;
  }

  // Métodos de selección Deudores
  seleccionarGenDeudas(id: string, nombre: string) {
    this.idGeneracion = id;
    this.nombreGenDeudas = nombre;
    this.dropdownAbierto = null;
  }
  seleccionarGrupoDeudas(id: string) {
    this.idGrupo = id;
    this.dropdownAbierto = null;
  }
  seleccionarSemestreDeudas(semestre: string) {
    this.semestreDeudas = semestre;
    this.dropdownAbierto = null;
  }

  // Métodos de selección Al Corriente
  seleccionarGenCorriente(id: string, nombre: string) {
    this.genCorriente = id;
    this.nombreGenCorriente = nombre;
    this.dropdownAbierto = null;
  }
  seleccionarGrupoCorriente(id: string) {
    this.grupoCorriente = id;
    this.dropdownAbierto = null;
  }
  seleccionarSemestreCorriente(semestre: string) {
    this.semestreCorriente = semestre;
    this.dropdownAbierto = null;
  }

  cargarDashboard() {
    this.http.get<any>(`${this.apiUrl}/dashboard`).subscribe({
      next: (data) => {
        this.ingresosHoy = data.ingresos_hoy;
        this.ingresosMes = data.ingresos_mes;
      },
      error: (err) => console.error('Error cargando el dashboard financiero:', err)
    });
  }

  setearMesActual() {
    const hoy = new Date();
    const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

    const yyyyInicio = primerDia.getFullYear();
    const mmInicio = String(primerDia.getMonth() + 1).padStart(2, '0');
    const ddInicio = String(primerDia.getDate()).padStart(2, '0');
    this.fechaInicio = `${yyyyInicio}-${mmInicio}-${ddInicio}`;

    const yyyyFin = hoy.getFullYear();
    const mmFin = String(hoy.getMonth() + 1).padStart(2, '0');
    const ddFin = String(hoy.getDate()).padStart(2, '0');
    this.fechaFin = `${yyyyFin}-${mmFin}-${ddFin}`;
  }

  mostrarError(mensaje: string) {
    this.mensajeError = mensaje;
    if (this.timeoutError) { clearTimeout(this.timeoutError); }
    this.timeoutError = setTimeout(() => {
      this.cerrarError();
    }, 4000); 
  }

  cerrarError() {
    this.mensajeError = '';
  }

  cargarCatalogos() {
    this.http.get<any[]>(`${this.apiCatalogos}/generaciones`).subscribe({
      next: (data) => {
        this.generaciones = data.map(g => ({
          id: g.id || g.id_generacion,
          nombre: g.nombre || g.nombre_generacion || 'Sin nombre'
        }));
      },
      error: (err) => console.error('Error generaciones:', err)
    });

    this.http.get<any[]>(`${this.apiCatalogos}/grupos`).subscribe({
      next: (data) => {
        if (!data || data.length === 0) {
          this.grupos = [{id: 'A', nombre: 'A'}, {id: 'B', nombre: 'B'}];
          return;
        }

        const unicos = data.filter((item, index, self) => {
          const nombreActual = (item.nombre || item.nombre_grupo || '').trim();
          return index === self.findIndex((t) => 
            (t.nombre || t.nombre_grupo || '').trim() === nombreActual
          );
        });
        
        this.grupos = unicos.map(gr => {
          const valor = (gr.nombre || gr.nombre_grupo || '').trim();
          return { id: valor, nombre: valor };
        }).filter(gr => gr.nombre !== '').sort((a, b) => a.nombre.localeCompare(b.nombre));

        if (this.grupos.length === 0) {
          this.grupos = [{id: 'A', nombre: 'A'}, {id: 'B', nombre: 'B'}];
        }
      },
      error: (err) => {
        console.error('Error grupos:', err);
        this.grupos = [{id: 'A', nombre: 'A'}, {id: 'B', nombre: 'B'}];
      }
    });
  }

  private descargarDocumento(url: string, nombreArchivo: string): void {
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob: Blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        
        // 🔥 Mejoras para evitar la pestaña "(anonymous)"
        a.style.display = 'none'; 
        a.href = downloadUrl;
        a.download = nombreArchivo;
        a.target = '_self'; // Obliga al navegador a quedarse en la misma ventana
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        // 🔥 Le damos un micro-respiro al navegador antes de limpiar la memoria
        setTimeout(() => {
          window.URL.revokeObjectURL(downloadUrl);
        }, 250);
      },
      error: (err) => this.mostrarError('Error al generar el documento. Revisa la conexión con el servidor.')
    });
  }

  descargarCorteCaja(formato: string) {
    const url = `${this.apiUrl}/corte-caja?formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Corte_de_Caja_HOY.${ext}`);
  }

  descargarIngresos(formato: string) {
    if (!this.fechaInicio || !this.fechaFin) { 
      this.mostrarError('⚠️ Por favor, selecciona una fecha de inicio y una fecha de fin.'); 
      return; 
    }
    if (this.fechaInicio > this.fechaFin) {
      this.mostrarError('❌ La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }

    const url = `${this.apiUrl}/ingresos?inicio=${this.fechaInicio}&fin=${this.fechaFin}&formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Ingresos_${this.fechaInicio}_al_${this.fechaFin}.${ext}`);
  }

  descargarDeudores(formato: string) {
    if (!this.idGeneracion) { 
      this.mostrarError('⚠️ Por favor, selecciona una generación antes de generar el reporte.'); 
      return; 
    }
    // 🚀 Se agrega el semestre a la URL
    const url = `${this.apiUrl}/deudores?generacion=${this.idGeneracion}&grupo=${this.idGrupo}&semestre=${this.semestreDeudas}&formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Deudores_Gen_${this.idGeneracion}.${ext}`);
  }

  descargarAlCorriente(formato: string) {
    if (!this.genCorriente) { 
      this.mostrarError('⚠️ Por favor, selecciona una generación antes de generar el reporte.'); 
      return; 
    }
    // 🚀 Se agrega el semestre a la URL
    const url = `${this.apiUrl}/al-corriente?generacion=${this.genCorriente}&grupo=${this.grupoCorriente}&semestre=${this.semestreCorriente}&formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Alumnos_Corriente_Gen_${this.genCorriente}.${ext}`);
  }
}
/* import { Component, OnInit } from '@angular/core'; 
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { HttpClient } from '@angular/common/http'; 

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule], 
  templateUrl: './reportes.html',
  styleUrl: './reportes.css',
})
export class Reportes implements OnInit { 
  generaciones: any[] = [];
  grupos: any[] = [];

  fechaInicio: string = '';
  fechaFin: string = '';
  idGeneracion: string = '';
  idGrupo: string = '';
  genCorriente: string = '';
  grupoCorriente: string = '';

  // 🚩 Ahora inician en 0, esperando que el backend mande los datos reales
  ingresosHoy: number = 0;
  ingresosMes: number = 0;

  // Variables de la alerta flotante
  mensajeError: string = '';
  timeoutError: any;

  private apiUrl = 'http://localhost:5000/api/reportes';
  private apiCatalogos = 'http://localhost:5000/api'; 

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.cargarCatalogos();
    this.setearMesActual(); 
    this.cargarDashboard(); // 🚩 Disparamos la petición del dinero real
  }

  // 🚩 Cargar Dinero Real desde la Base de Datos
  cargarDashboard() {
    this.http.get<any>(`${this.apiUrl}/dashboard`).subscribe({
      next: (data) => {
        this.ingresosHoy = data.ingresos_hoy;
        this.ingresosMes = data.ingresos_mes;
      },
      error: (err) => {
        console.error('Error cargando el dashboard financiero:', err);
      }
    });
  }

  // Mostrar mes actual por defecto
  setearMesActual() {
    const hoy = new Date();
    const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

    const yyyyInicio = primerDia.getFullYear();
    const mmInicio = String(primerDia.getMonth() + 1).padStart(2, '0');
    const ddInicio = String(primerDia.getDate()).padStart(2, '0');
    this.fechaInicio = `${yyyyInicio}-${mmInicio}-${ddInicio}`;

    const yyyyFin = hoy.getFullYear();
    const mmFin = String(hoy.getMonth() + 1).padStart(2, '0');
    const ddFin = String(hoy.getDate()).padStart(2, '0');
    this.fechaFin = `${yyyyFin}-${mmFin}-${ddFin}`;
  }

  // Lógica de la Alerta Visual (Toast)
  mostrarError(mensaje: string) {
    this.mensajeError = mensaje;
    if (this.timeoutError) { clearTimeout(this.timeoutError); }
    this.timeoutError = setTimeout(() => {
      this.cerrarError();
    }, 4000); 
  }

  cerrarError() {
    this.mensajeError = '';
  }

  cargarCatalogos() {
    this.http.get<any[]>(`${this.apiCatalogos}/generaciones`).subscribe({
      next: (data) => {
        this.generaciones = data.map(g => ({
          id: g.id || g.id_generacion,
          nombre: g.nombre || g.nombre_generacion || 'Sin nombre'
        }));
      },
      error: (err) => console.error('Error generaciones:', err)
    });

    this.http.get<any[]>(`${this.apiCatalogos}/grupos`).subscribe({
      next: (data) => {
        if (!data || data.length === 0) {
          this.grupos = [{id: 'A', nombre: 'A'}, {id: 'B', nombre: 'B'}];
          return;
        }

        const unicos = data.filter((item, index, self) => {
          const nombreActual = (item.nombre || item.nombre_grupo || '').trim();
          return index === self.findIndex((t) => 
            (t.nombre || t.nombre_grupo || '').trim() === nombreActual
          );
        });
        
        this.grupos = unicos.map(gr => {
          const valor = (gr.nombre || gr.nombre_grupo || '').trim();
          return { id: valor, nombre: valor };
        }).filter(gr => gr.nombre !== '').sort((a, b) => a.nombre.localeCompare(b.nombre));

        if (this.grupos.length === 0) {
          this.grupos = [{id: 'A', nombre: 'A'}, {id: 'B', nombre: 'B'}];
        }
      },
      error: (err) => {
        console.error('Error grupos:', err);
        this.grupos = [{id: 'A', nombre: 'A'}, {id: 'B', nombre: 'B'}];
      }
    });
  }

  private descargarDocumento(url: string, nombreArchivo: string): void {
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob: Blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = nombreArchivo;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(downloadUrl);
        document.body.removeChild(a);
      },
      error: (err) => this.mostrarError('Error al generar el documento. Revisa la conexión con el servidor.')
    });
  }

  descargarCorteCaja(formato: string) {
    const url = `${this.apiUrl}/corte-caja?formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Corte_de_Caja_HOY.${ext}`);
  }

  descargarIngresos(formato: string) {
    if (!this.fechaInicio || !this.fechaFin) { 
      this.mostrarError('⚠️ Por favor, selecciona una fecha de inicio y una fecha de fin.'); 
      return; 
    }
    if (this.fechaInicio > this.fechaFin) {
      this.mostrarError('❌ La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }

    const url = `${this.apiUrl}/ingresos?inicio=${this.fechaInicio}&fin=${this.fechaFin}&formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Ingresos_${this.fechaInicio}_al_${this.fechaFin}.${ext}`);
  }

  descargarDeudores(formato: string) {
    if (!this.idGeneracion) { 
      this.mostrarError('⚠️ Por favor, selecciona una generación antes de generar el reporte.'); 
      return; 
    }
    const url = `${this.apiUrl}/deudores?generacion=${this.idGeneracion}&grupo=${this.idGrupo}&formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Deudores_Gen_${this.idGeneracion}.${ext}`);
  }

  descargarAlCorriente(formato: string) {
    if (!this.genCorriente) { 
      this.mostrarError('⚠️ Por favor, selecciona una generación antes de generar el reporte.'); 
      return; 
    }
    const url = `${this.apiUrl}/al-corriente?generacion=${this.genCorriente}&grupo=${this.grupoCorriente}&formato=${formato}`;
    const ext = formato === 'excel' ? 'xlsx' : 'pdf';
    this.descargarDocumento(url, `Alumnos_Corriente_Gen_${this.genCorriente}.${ext}`);
  }
} */