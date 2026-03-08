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
  verPassword: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  togglePassword() {
    this.verPassword = !this.verPassword;
  }

  login() {
    this.errorMessage = '';
    this.isLoading = true;

    const data = { correo: this.correo, password: this.password };

    this.authService.login(data).subscribe({
      next: (res: any) => {
        this.authService.guardarSesion(res.token, res.rol, res.usuario);
    
        // ✅ LA LÍNEA MÁGICA: Guardamos el correo en la memoria del navegador
        localStorage.setItem('usuario_correo', this.correo);
        localStorage.setItem('usuario_nombre', res.usuario); // ¡Agrega esta línea!

        if (res.rol === 'ADMIN') {
          this.router.navigate(['/admin/dashboard']);
        } else if (res.rol === 'ALUMNO') {
          this.router.navigate(['/alumno/estado-cuenta']);
        }

        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage =
          err.error?.message || 'Usuario o contraseña incorrectos';
        this.isLoading = false;
      }
    });
  }
}