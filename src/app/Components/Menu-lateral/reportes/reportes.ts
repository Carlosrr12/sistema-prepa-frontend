import { Component, OnInit } from '@angular/core'; 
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
}