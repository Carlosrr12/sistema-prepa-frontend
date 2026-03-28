import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface LogSistema {
  id: number;
  fecha: string;
  usuario: string;
  accion: string; 
  modulo: string; 
  detalle: string;
  ip: string;
}

@Component({
  selector: 'app-bitacora',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './bitacora.html',
  styleUrls: ['./bitacora.css']
})
export class BitacoraComponent implements OnInit {
  private http = inject(HttpClient);
  
  logs: LogSistema[] = [];
  cargando: boolean = false;
  cargandoRespaldo: boolean = false; // 🔥 Variable para el estado del botón de respaldo

  ngOnInit() {
    this.obtenerLogs();
  }

  obtenerLogs() {
    this.cargando = true;
    this.http.get<LogSistema[]>(`${environment.apiUrl}/bitacora`).subscribe({
      next: (data) => {
        this.logs = data;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al traer la bitácora', err);
        this.cargando = false;
      }
    });
  }

  // 🔥 NUEVA FUNCIÓN: Descargar Respaldo SQL
  descargarRespaldo() {
    this.cargandoRespaldo = true;
    const urlRespaldo = `${environment.apiUrl}/reportes/respaldo`; 

    this.http.get(urlRespaldo, { responseType: 'blob' }).subscribe({
      next: (archivoBlob: Blob) => {
        const urlTemporal = window.URL.createObjectURL(archivoBlob);
        const enlace = document.createElement('a');
        enlace.href = urlTemporal;
        
        const fecha = new Date().toISOString().slice(0, 10); 
        enlace.download = `Respaldo_BD_${fecha}.sql`;
        enlace.click();
        
        window.URL.revokeObjectURL(urlTemporal);
        this.cargandoRespaldo = false;
        
        // Opcional: Recargar la bitácora para que muestre el log del respaldo que acabamos de hacer
        this.obtenerLogs(); 
      },
      error: (err) => {
        console.error("Error al generar el respaldo:", err);
        alert("Hubo un error al generar el respaldo. Revisa la consola de tu servidor.");
        this.cargandoRespaldo = false;
      }
    });
  }
}