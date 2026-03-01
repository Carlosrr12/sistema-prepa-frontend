import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterModule,CommonModule], 
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class AdminComponent implements OnInit {
  private authService = inject(AuthService);
  
  // Variable para guardar el rol y usarlo en el HTML
  rol: string | null = '';

  ngOnInit() {
    // 🚩 Recuperamos el rol del localStorage al iniciar
    this.rol = this.authService.obtenerRol();
  }

  salir() {
    this.authService.cerrarSesion();
  }
}