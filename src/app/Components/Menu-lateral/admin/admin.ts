import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../../header/header";
import { Footer } from "../../footer/footer";

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterModule, CommonModule, Footer, HeaderComponent], 
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class AdminComponent implements OnInit {
  private authService = inject(AuthService);
  
  rol: string | null = '';
  // ✅ Variable para controlar si el menú está contraído o expandido
  isCollapsed: boolean = false; 

  ngOnInit() {
    this.rol = this.authService.obtenerRol();
  }

  salir() {
    this.authService.cerrarSesion();
  }

  // ✅ Función que cambia el estado del menú
  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
  }
}