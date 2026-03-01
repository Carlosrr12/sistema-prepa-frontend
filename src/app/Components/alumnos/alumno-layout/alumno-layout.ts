import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service'; // Ajusta la ruta a tu servicio

@Component({
  selector: 'app-alumno-layout',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './alumno-layout.html',
  styleUrls: ['./alumno-layout.css']
})
export class AlumnoLayoutComponent {
  private authService = inject(AuthService);

  salir() {
    this.authService.cerrarSesion();
  }
}