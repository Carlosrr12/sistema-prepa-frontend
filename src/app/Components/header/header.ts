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
  rolUsuario: string = ''; 
  
  menuAbierto: boolean = false; 
  mostrarModalSalir: boolean = false;
  isDarkMode: boolean = false; 

  ngOnInit() {
    // 1. Cargar el ROL estáticamente (este no cambia en tiempo real)
    this.rolUsuario = localStorage.getItem('usuario_rol') || 'ADMIN'; 
    
    // 🔥 2. SUSCRIPCIÓN REACTIVA AL NOMBRE DE USUARIO 🔥
    // Escucha automáticamente los cambios hechos desde el perfil
    this.authService.nombreUsuario$.subscribe((nuevoNombre: string) => {
      if (nuevoNombre) {
        this.nombreUsuario = nuevoNombre;
        this.iniciales = this.obtenerIniciales(nuevoNombre);
      } else {
        // Fallback por si acaso
        this.nombreUsuario = 'Administrador';
        this.iniciales = 'AD';
      }
    });

    // 3. Cargar preferencia de tema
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

  // ✅ Mejora de robustez: evita fallos si hay espacios dobles
  obtenerIniciales(nombre: string): string {
    if (!nombre) return 'U';
    return nombre.trim().split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().substring(0, 2);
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

  irAPerfil() {
    this.menuAbierto = false; 
    if (this.rolUsuario === 'ALUMNO') {
      this.router.navigate(['/alumno/perfil']); 
    } else {
      this.router.navigate(['/admin/perfil']); 
    }
  }
}