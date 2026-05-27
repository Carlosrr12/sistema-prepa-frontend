import { Component, ViewChild, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent implements OnInit, AfterViewInit {
  correo: string = '';
  password: string = '';
  recordar: boolean = false;
  errorMessage: string = '';
  isLoading: boolean = false;
  verPassword: boolean = false;

  @ViewChild('correoInput') correoInput!: ElementRef;
  @ViewChild('passwordInput') passwordInput!: ElementRef;

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit() {
    const correoGuardado = localStorage.getItem('correo_recordado');
    if (correoGuardado) {
      this.correo = correoGuardado;
      this.recordar = true;
    }
  }

  // MEJORA 2: Autofocus al cargar la vista
  ngAfterViewInit() {
    setTimeout(() => {
      this.correoInput?.nativeElement?.focus();
    }, 100);
  }

  togglePassword() { this.verPassword = !this.verPassword; }

  // METODO PARA AUTOCOMPLETADO
  onEnterCorreo() {
    const passValue = this.passwordInput?.nativeElement?.value;
    const correoValue = this.correoInput?.nativeElement?.value;

    if (correoValue && passValue) {
      this.correo = correoValue;
      this.password = passValue;
      this.login();
    } else {
      this.focusPassword();
    }
  }

  focusPassword() {
    setTimeout(() => {
      if (this.passwordInput) {
        this.passwordInput.nativeElement.focus();
      }
    }, 50);
  }

  mostrarSoporte() {
    Swal.fire({
      title: '<span style="color:#60a5fa">Soporte Técnico</span>',
      icon: 'info',
      iconColor: '#3b82f6',
      html: `
        <div style="text-align: left; font-family: sans-serif; color: #e2e8f0; line-height: 1.6; font-size: 16px;">
          <p style="margin-bottom: 20px; border-bottom: 1px solid #334155; padding-bottom: 15px;">
            Si tienes dificultades para acceder, por favor utiliza los siguientes medios:
          </p>
          <div style="display: flex; flex-direction: column; gap: 16px; word-break: break-word;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <i class="fa-solid fa-envelope" style="color: #60a5fa; font-size: 20px; min-width: 25px; text-align: center;"></i>
              <span><b style="font-size: 13px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">Correo</b><br><span style="font-size: 16px;">prepajmu16@gmail.com</span></span>
            </div>
            <div style="display: flex; align-items: center; gap: 12px;">
              <i class="fa-solid fa-phone" style="color: #60a5fa; font-size: 20px; min-width: 25px; text-align: center;"></i>
              <span><b style="font-size: 13px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">Teléfono</b><br><span style="font-size: 16px;">487 871 4980</span></span>
            </div>
            <div style="display: flex; align-items: center; gap: 12px;">
              <i class="fa-solid fa-clock" style="color: #60a5fa; font-size: 20px; min-width: 25px; text-align: center;"></i>
              <span><b style="font-size: 13px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">Horario</b><br><span style="font-size: 16px;">Lun a Vie — 2:00 pm a 8:00 pm</span></span>
            </div>
          </div>
        </div>
      `,
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#3b82f6',
      background: '#0f172a',
      padding: '2rem',
      customClass: {
        popup: 'border-blue-soft'
      }
    });
  }

  login() {
    if (this.isLoading) return;

    // MEJORA 1: Limpiar espacios antes de validar
    this.correo = this.correo ? this.correo.trim() : '';
    this.password = this.password ? this.password.trim() : '';

    if (!this.correo || !this.password) {
      this.errorMessage = "Por favor, completa todos los campos.";
      return;
    }

    this.errorMessage = '';
    this.isLoading = true;

    this.authService.login({ correo: this.correo, password: this.password }).subscribe({
      next: (res: any) => {
        // 🔥 AHORA LE PASAMOS LOS 4 PARÁMETROS EXACTOS AL SERVICIO
        this.authService.guardarSesion(res.token, res.rol, res.nombre, res.correo);
        
        if (this.recordar) {
          localStorage.setItem('correo_recordado', this.correo);
        } else {
          localStorage.removeItem('correo_recordado');
        }

        const rolesAdmin = ['SISTEMAS','ADMIN','LECTURA'];
        setTimeout(() => {
          if (rolesAdmin.includes(res.rol)) {
            this.router.navigate(['/admin/dashboard']);
          } else if (res.rol === 'ALUMNO') {
            this.router.navigate(['/alumno/estado-cuenta']);
          } else {
            this.errorMessage = 'Rol no reconocido';
            this.isLoading = false;
          }
        }, 800);
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Credenciales incorrectas';
        this.isLoading = false;
      }
    });
  }
}