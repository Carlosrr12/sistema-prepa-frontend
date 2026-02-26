import { Routes } from '@angular/router';
import { LoginComponent } from './Components/auth/login/login';
import { AdminComponent } from './Components/admin/admin';
import { AlumnoComponent } from './Components/alumnos/alumno/alumno';
import { authGuard } from './Components/auth/login/auth.guard';
import { UsuariosComponent } from './Components/usuarios/usuarios';
import { DashboardComponent } from './Components/dashboard/dashboard';
import { EstadoCuentaComponent } from './Components/alumnos/estado-cuenta/estado-cuenta';
// 🚩 IMPORTA EL NUEVO LAYOUT
import { AlumnoLayoutComponent } from './Components/alumnos/alumno-layout/alumno-layout';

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
      { path: 'usuarios', component: UsuariosComponent },
      { path: 'alumnos', component: AlumnoComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // 🛡️ SECCIÓN ALUMNO (CORREGIDA)
  {
    path: 'alumno',
    component: AlumnoLayoutComponent, // 🚩 Cambiado de AdminComponent a AlumnoLayoutComponent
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
  /* {
    path: 'admin',
    loadChildren: () =>
      import('./admin/admin.routes').then(m => m.ADMIN_ROUTES)
  },

  {
    path: 'alumno',
    loadChildren: () =>
      import('./alumno/alumno.routes').then(m => m.ALUMNO_ROUTES)
  } */

