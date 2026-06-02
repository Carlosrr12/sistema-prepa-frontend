import { Component, inject, OnInit, HostListener } from '@angular/core';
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

    // 🔥 NUEVO: Si entran desde un celular, el menú arranca cerrado
    if (window.innerWidth <= 768) {
      this.isCollapsed = true;
    }
  }

  // Opcional pero recomendado: Si giran el celular o achican la ventana del PC, se oculta
  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    if (event.target.innerWidth <= 768) {
      this.isCollapsed = true;
    } else {
      this.isCollapsed = false;
    }
  }

  esPersonal(): boolean {
    return ['SISTEMAS','ADMIN','LECTURA'].includes(this.rol);
  }

  toggleSidebar(): void {
    this.isCollapsed = !this.isCollapsed;
  }

  cerrarMenuMovil(): void {
    if (window.innerWidth <= 768) {
      this.isCollapsed = true;
    }
  }

}