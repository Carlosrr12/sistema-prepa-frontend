import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Redirección inicial
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  // 🚪 MÓDULO DE AUTENTICACIÓN (Login) - Lazy Loading
  { 
    path: 'login', 
    loadComponent: () => import('./Components/auth/login/login').then(m => m.LoginComponent)
    // O si usas auth.routes.ts: loadChildren: () => import('./Components/auth/auth.routes').then(m => m.AUTH_ROUTES)
  },
  
  // 🛡️ SECCIÓN ADMINISTRATIVA - Lazy Loading
  {
    path: 'admin',
    loadComponent: () => import('./Components/Menu-lateral/admin/admin').then(m => m.AdminComponent), 
    canActivate: [authGuard],
    data: { roles: ['SISTEMAS', 'ADMIN', 'LECTURA'] },
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { 
        path: 'dashboard', 
        loadComponent: () => import('./Components/Menu-lateral/dashboard/dashboard').then(m => m.DashboardComponent) 
      },
      { 
        path: 'usuarios', 
        loadComponent: () => import('./Components/usuarios/usuarios').then(m => m.UsuariosComponent) 
      },
      { 
        path: 'generaciones', 
        loadComponent: () => import('./Components/Menu-lateral/generaciones/generaciones').then(m => m.GeneracionesComponent) 
      },
      { 
        path: 'alumnos', 
        loadComponent: () => import('./Components/alumnos/alumno/alumno').then(m => m.AlumnoComponent) 
      },
      { 
        path: 'grupos', 
        loadComponent: () => import('./Components/Menu-lateral/grupos/grupos').then(m => m.GruposComponent) 
      },
      { 
        path: 'costos', 
        loadComponent: () => import('./Components/pagos/estructura-pagos/estructura-pagos').then(m => m.EstructuraPagosComponent) 
      },
      { 
        path: 'caja', 
        loadComponent: () => import('./Components/pagos/caja-admin/caja-admin').then(m => m.CajaComponent) 
      },
      { 
        path: 'perfil', 
        loadComponent: () => import('./Components/pagos/perfil/perfil').then(m => m.PerfilComponent) 
      },
      { 
        path: 'reportes', 
        loadComponent: () => import('./Components/Menu-lateral/reportes/reportes').then(m => m.Reportes) 
      },
      
      // ✅ BITÁCORA RESTRINGIDA
      { 
        path: 'bitacora', 
        loadComponent: () => import('./Components/Menu-lateral/bitacora/bitacora').then(m => m.BitacoraComponent),
        canActivate: [authGuard], // Aseguramos que el guard se ejecute de nuevo aquí
        data: { roles: ['SISTEMAS'] } 
      }
    ]
  },

 // 🛡️ SECCIÓN ALUMNO - Lazy Loading
  {
    path: 'alumno',
    loadComponent: () => import('./Components/alumnos/alumno-layout/alumno-layout').then(m => m.AlumnoLayoutComponent), 
    canActivate: [authGuard],
    data: { roles: ['ALUMNO'] },
    children: [
      { path: '', redirectTo: 'estado-cuenta', pathMatch: 'full' },
      { 
        path: 'estado-cuenta', 
        loadComponent: () => import('./Components/alumnos/estado-cuenta/estado-cuenta').then(m => m.EstadoCuentaComponent) 
      },
      // 🔥 LA SOLUCIÓN: Le damos al alumno su propia ruta de perfil
      { 
        path: 'perfil', 
        loadComponent: () => import('./Components/pagos/perfil/perfil').then(m => m.PerfilComponent) 
      }
    ]
  },

  // Ruta comodín para manejar errores 404
  { path: '**', redirectTo: 'login' }
];





/* import { Routes } from '@angular/router';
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
]; */