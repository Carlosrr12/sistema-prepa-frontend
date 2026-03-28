import { Routes } from '@angular/router';
import { LoginComponent } from './Components/auth/login/login';
import { AdminComponent } from './Components/Menu-lateral/admin/admin';
import { authGuard } from './core/guards/auth.guard';
import { UsuariosComponent } from './Components/usuarios/usuarios';
import { DashboardComponent } from './Components/Menu-lateral/dashboard/dashboard';
import { AlumnoComponent } from './Components/alumnos/alumno/alumno';
import { GruposComponent } from './Components/Menu-lateral/grupos/grupos';
import { GeneracionesComponent } from './Components/Menu-lateral/generaciones/generaciones'; 
import { EstructuraPagosComponent } from './Components/pagos/estructura-pagos/estructura-pagos';
import { CajaComponent } from './Components/pagos/caja-admin/caja-admin';
import { PerfilComponent } from './Components/pagos/perfil/perfil';
import { Reportes } from './Components/Menu-lateral/reportes/reportes';
import { AlumnoLayoutComponent } from './Components/alumnos/alumno-layout/alumno-layout';
import { EstadoCuentaComponent } from './Components/alumnos/estado-cuenta/estado-cuenta';
import { BitacoraComponent } from './Components/Menu-lateral/bitacora/bitacora'; 

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  
  // 🛡️ SECCIÓN ADMINISTRATIVA (SISTEMAS, ADMIN, LECTURA)
  {
    path: 'admin',
    component: AdminComponent, 
    canActivate: [authGuard],
    // ✅ Los roles de aquí pueden ver el menú administrativo general
    data: { roles: ['SISTEMAS', 'ADMIN', 'LECTURA'] },
    children: [
      { path: 'dashboard', component: DashboardComponent }, 
      { path: 'usuarios', component: UsuariosComponent },
      { path: 'generaciones', component: GeneracionesComponent },
      { path: 'alumnos', component: AlumnoComponent },
      { path: 'grupos', component: GruposComponent },
      { path: 'costos', component: EstructuraPagosComponent }, 
      { path: 'caja', component: CajaComponent },
      { path: 'perfil', component: PerfilComponent },
      { path: 'reportes', component: Reportes },
      
      // ✅ BITÁCORA RESTRINGIDA: Solo SISTEMAS tiene acceso
      { 
        path: 'bitacora', 
        component: BitacoraComponent,
        data: { roles: ['SISTEMAS'] } 
      },

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // 🛡️ SECCIÓN ALUMNO
  {
    path: 'alumno',
    component: AlumnoLayoutComponent, 
    canActivate: [authGuard],
    data: { roles: ['ALUMNO'] },
    children: [
      { path: 'estado-cuenta', component: EstadoCuentaComponent }, 
      { path: '', redirectTo: 'estado-cuenta', pathMatch: 'full' }
    ]
  },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];