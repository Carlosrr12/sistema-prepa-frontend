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
import { GeneracionesComponent } from './Components/Menu-lateral/generaciones/generaciones'; 

// 🚩 IMPORTAMOS LOS NUEVOS MÓDULOS FINANCIEROS (ADMIN)
import { EstructuraPagosComponent } from './Components/pagos/estructura-pagos/estructura-pagos';
import { CajaComponent } from './Components/pagos/caja-admin/caja-admin';
import { PerfilComponent } from './Components/pagos/perfil/perfil';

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
      { path: 'generaciones', component: GeneracionesComponent },
      { path: 'usuarios', component: UsuariosComponent },
      { path: 'alumnos', component: AlumnoComponent },
      { path: 'grupos', component: GruposComponent },
      { path: 'costos', component: EstructuraPagosComponent }, // Configurar precios por generación
      { path: 'caja', component: CajaComponent },
      { path: 'perfil', component: PerfilComponent },
                     // Buscar alumno y cobrar

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // 🛡️ SECCIÓN ALUMNO
  {
    path: 'alumno',
    component: AlumnoLayoutComponent, 
    canActivate: [authGuard],
    data: { rol: 'ALUMNO' },
    children: [
      // 💰 EL ESTADO DE CUENTA (Ya lo tenías creado)
      { path: 'estado-cuenta', component: EstadoCuentaComponent }, 
      { path: '', redirectTo: 'estado-cuenta', pathMatch: 'full' }
    ]
  },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];