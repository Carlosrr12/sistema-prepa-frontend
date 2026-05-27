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
  cargandoRespaldo: boolean = false;

  ngOnInit() {
    this.obtenerLogs();
  }

  obtenerLogs() {
    this.cargando = true;
    
    // 🔥 TRUCO ANTI-CACHÉ: Generamos una marca de tiempo única
    const params = { t: new Date().getTime().toString() };

    this.http.get<LogSistema[]>(`${environment.apiUrl}/bitacora`, { params }).subscribe({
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
        
        // 🕒 OBTENEMOS LA FECHA LOCAL EXACTA DE TU COMPUTADORA
        const fechaLocal = new Date();
        const dia = String(fechaLocal.getDate()).padStart(2, '0');
        const mes = String(fechaLocal.getMonth() + 1).padStart(2, '0'); // Los meses empiezan en 0
        const anio = fechaLocal.getFullYear();
        const horas = String(fechaLocal.getHours()).padStart(2, '0');
        const minutos = String(fechaLocal.getMinutes()).padStart(2, '0');

        enlace.download = `Respaldo_Prepa_${dia}_${mes}_${anio}_${horas}${minutos}.sql`;
        enlace.click();
        
        window.URL.revokeObjectURL(urlTemporal);
        this.cargandoRespaldo = false;
        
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