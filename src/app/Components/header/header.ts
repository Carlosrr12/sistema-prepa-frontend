import { Component, OnInit, inject, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router'; 
import { AuthService } from '../../core/services/auth.service'; 

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrls: ['./header.css']
})
export class HeaderComponent implements OnInit {
  private router = inject(Router); 
  private eRef = inject(ElementRef); 
  private authService = inject(AuthService); 

  nombreUsuario: string = '';
  iniciales: string = '';
  rolUsuario: string = ''; // 🔥 Nueva variable para guardar el rol
  
  menuAbierto: boolean = false; 
  mostrarModalSalir: boolean = false;
  isDarkMode: boolean = false; 

  ngOnInit() {
    // 1. Cargar datos de usuario y ROL
    const usuarioLogueado = localStorage.getItem('usuario_nombre');
    this.rolUsuario = localStorage.getItem('usuario_rol') || 'ADMIN'; // Extraemos el rol
    
    if (usuarioLogueado) {
      this.nombreUsuario = usuarioLogueado;
      this.iniciales = this.obtenerIniciales(usuarioLogueado);
    } else {
      this.nombreUsuario = 'Administrador';
      this.iniciales = 'AD';
    }

    // 2. Cargar preferencia de tema
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      this.isDarkMode = true;
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    if (this.isDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
  }

  obtenerIniciales(nombre: string): string {
    return nombre.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }

  toggleMenu(event: Event) {
    event.preventDefault(); 
    event.stopPropagation(); 
    this.menuAbierto = !this.menuAbierto;
  }

  @HostListener('document:click', ['$event'])
  clicFueraDelMenu(event: Event) {
    if (!this.eRef.nativeElement.contains(event.target)) {
      this.menuAbierto = false;
    }
  }

  intentarCerrarSesion() {
    this.menuAbierto = false; 
    this.mostrarModalSalir = true; 
  }

  cancelarSalida() { this.mostrarModalSalir = false; }
  
  confirmarSalida() {
    this.mostrarModalSalir = false;
    this.authService.cerrarSesion();
  }

  // 🔥 ENRUTAMIENTO INTELIGENTE SEGÚN EL ROL 🔥
  irAPerfil() {
    this.menuAbierto = false; 
    if (this.rolUsuario === 'ALUMNO') {
      this.router.navigate(['/alumno/perfil']); // Ruta para el estudiante
    } else {
      this.router.navigate(['/admin/perfil']); // Ruta para el personal
    }
  }
}