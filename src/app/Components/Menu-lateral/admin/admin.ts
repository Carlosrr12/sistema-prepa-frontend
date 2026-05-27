import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../../header/header";
import { FooterComponent } from "../../footer/footer";

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterModule, CommonModule, FooterComponent, HeaderComponent],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class AdminComponent implements OnInit {

  private authService = inject(AuthService);

  rol: string = '';
  isCollapsed: boolean = false;

  ngOnInit(): void {
    this.rol = (this.authService.obtenerRol() || '').toUpperCase();
  }

  esPersonal(): boolean {
    return ['SISTEMAS','ADMIN','LECTURA'].includes(this.rol);
  }

  toggleSidebar(): void {
    this.isCollapsed = !this.isCollapsed;
  }

  // 🔥 NUEVA FUNCIÓN: Cierra el menú solo si estamos en tamaño celular (768px o menos)
  cerrarMenuMovil(): void {
    if (window.innerWidth <= 768) {
      this.isCollapsed = true;
    }
  }

}