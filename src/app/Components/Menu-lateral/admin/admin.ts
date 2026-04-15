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
  isCollapsed: boolean = true; 

  ngOnInit() {
    // Aseguramos que el rol esté en mayúsculas para que el @if funcione sin fallos
    this.rol = (this.authService.obtenerRol() || '').toUpperCase();
  }

  esPersonal() {
    return ['SISTEMAS', 'ADMIN', 'LECTURA'].includes(this.rol);
  }

  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
  }
}