import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment'; // Ajusta la ruta a tu environment
import { Alumno, DashboardAdminResponse } from '../models/alumno.model';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  // ✅ Usamos el entorno para que sea dinámico (localhost o el servidor real)
  private apiUrl = environment.apiUrl; 
  
  // ✅ Usamos inject() para mantener el mismo estilo moderno que tu AuthService
  private http = inject(HttpClient); 

  getDatosDashboard(): Observable<DashboardAdminResponse> {
    // Apuntamos al endpoint correcto usando la variable
    return this.http.get<DashboardAdminResponse>(`${this.apiUrl}/dashboard/admin`);
  }
}