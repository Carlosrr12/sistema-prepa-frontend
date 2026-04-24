import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2'; // 🔥 Importación de SweetAlert2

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

  constructor(private authService: AuthService, private router: Router) {}

  togglePassword() {
    this.verPassword = !this.verPassword;
  }

  // ✅ NUEVO: Método para mostrar el modal de soporte
  mostrarSoporte() {
    Swal.fire({
      title: 'Soporte Técnico',
      html: `
        <div style="text-align: left; font-size: 0.95rem;">
          <p>Si tienes problemas para acceder, contacta a la administración:</p>
          <p style="margin-top: 10px;">📧 <b>Correo:</b> prepajmu16@gmail.com</p>
          <p>📞 <b>Teléfono:</b> 4878714980</p>
          <p>⏰ <b>Horario:</b> Lun a Vie - 2:00 a 8:00 pm</p>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#3b82f6',
      background: 'var(--bg-card)',
      color: 'var(--text-main)'
    });
  }

  login() {
    this.errorMessage = '';
    this.isLoading = true;

    const data = { correo: this.correo, password: this.password };

    this.authService.login(data).subscribe({
      next: (res: any) => {
        this.authService.guardarSesion(res.token, res.rol, res.usuario);
        localStorage.setItem('usuario_correo', this.correo);
        localStorage.setItem('usuario_nombre', res.usuario);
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