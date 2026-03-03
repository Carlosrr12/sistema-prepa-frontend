import { Routes } from '@angular/router';
import { LoginComponent } from './Components/auth/login/login';
import { AdminComponent } from './Components/Menu-lateral/admin/admin';
import { AlumnoComponent } from './Components/alumnos/alumno/alumno';
import { authGuard } from './core/guards/auth.guard'
import { UsuariosComponent } from './Components/usuarios/usuarios';
import { DashboardComponent } from './Components/Menu-lateral/dashboard/dashboard';
import { EstadoCuentaComponent } from './Components/alumnos/estado-cuenta/estado-cuenta';
import { AlumnoLayoutComponent } from './Components/alumnos/alumno-layout/alumno-layout';
import { GruposComponent } from './Components/Menu-lateral/grupos/grupos';
// 🚩 1. IMPORTA TU NUEVO COMPONENTE DE GENERACIONES
// (Verifica que la ruta coincida con donde se guardó tu archivo)
import { GeneracionesComponent } from './Components/Menu-lateral/generaciones/generaciones'; 

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  
  // 🛡️ SECCIÓN ADMINISTRADOR
  {
    path: 'admin',
    component: AdminComponent, 
    canActivate: [authGuard],
    data: { rol: 'ADMIN' },
    children: [
      { path: 'dashboard', component: DashboardComponent }, 
      
      // 🚩 2. AGREGA LA RUTA DE GENERACIONES AQUÍ
      { path: 'generaciones', component: GeneracionesComponent },
      
      { path: 'usuarios', component: UsuariosComponent },
      { path: 'alumnos', component: AlumnoComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'grupos', component: GruposComponent }
    ]
  },

  // 🛡️ SECCIÓN ALUMNO
  {
    path: 'alumno',
    component: AlumnoLayoutComponent, 
    canActivate: [authGuard],
    data: { rol: 'ALUMNO' },
    children: [
      { path: 'estado-cuenta', component: EstadoCuentaComponent }, 
      { path: '', redirectTo: 'estado-cuenta', pathMatch: 'full' }
    ]
  },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];