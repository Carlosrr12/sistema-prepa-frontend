import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
// ✅ Importa tanto el modelo de Alumno como la nueva interfaz de respuesta
import { Alumno, DashboardAdminResponse } from '../models/alumno.model';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private apiUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient) {}

  // 🚀 Ahora el servicio sabe exactamente qué tipo de datos recibe de Flask
  getDatosDashboard(): Observable<DashboardAdminResponse> {
    return this.http.get<DashboardAdminResponse>(`${this.apiUrl}/dashboard/admin`);
  }
}