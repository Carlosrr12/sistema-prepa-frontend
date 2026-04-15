import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  correo: string = '';
  password: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;
  
  // ✅ FIX: Agregamos de nuevo estas dos líneas
  verPassword: boolean = false;

  constructor(private authService: AuthService, private router: Router) {}

  // ✅ FIX: Agregamos el método para el ojito
  togglePassword() {
    this.verPassword = !this.verPassword;
  }

  login() {
    this.errorMessage = '';
    this.isLoading = true;

    const data = { correo: this.correo, password: this.password };

    this.authService.login(data).subscribe({
      next: (res: any) => {
        // Guardamos en el servicio
        this.authService.guardarSesion(res.token, res.rol, res.usuario);
        
        // Guardamos en LocalStorage para los componentes como el Header
        localStorage.setItem('usuario_correo', this.correo);
        localStorage.setItem('usuario_nombre', res.usuario);
        
        // 🔥 NUEVO: Guardamos el rol para que el Header sepa si es Alumno o Admin 🔥
        localStorage.setItem('usuario_rol', res.rol);

        const rolesAdministrativos = ['SISTEMAS', 'ADMIN', 'LECTURA'];

        if (rolesAdministrativos.includes(res.rol)) {
          this.router.navigate(['/admin/dashboard']);
        } else if (res.rol === 'ALUMNO') {
          this.router.navigate(['/alumno/estado-cuenta']);
        } else {
          this.errorMessage = 'Rol no reconocido por el sistema.';
        }

        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Usuario o contraseña incorrectos';
        this.isLoading = false;
      }
    });
  }
}