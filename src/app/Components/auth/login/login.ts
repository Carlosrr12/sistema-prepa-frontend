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

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  login() {
    this.errorMessage = '';
    this.isLoading = true;

    const data = {
      correo: this.correo,
      password: this.password
    };

    this.authService.login(data).subscribe({
      next: (res: any) => {
        // Guardamos los datos recibidos del backend
        this.authService.guardarSesion(
          res.token,
          res.rol,
          res.usuario
        );

        // 🚀 REDIRECCIÓN LIMPIA SEGÚN ROL
        if (res.rol === 'ADMIN') {
          // Navegamos a la ruta completa del hijo
          this.router.navigate(['/admin/dashboard']); 
        } else if (res.rol === 'ALUMNO') {
          // El alumno va a su sección de inicio
          this.router.navigate(['/alumno/estado-cuenta']); 
        }
        
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Error de conexión o credenciales incorrectas';
        this.isLoading = false;
      }
    });
  }
}