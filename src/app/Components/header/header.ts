import { Component, OnInit, inject, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router'; 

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

  nombreUsuario: string = '';
  iniciales: string = '';
  menuAbierto: boolean = false; 

  ngOnInit() {
    const usuarioLogueado = localStorage.getItem('usuario_nombre');
    if (usuarioLogueado) {
      this.nombreUsuario = usuarioLogueado;
      this.iniciales = this.obtenerIniciales(usuarioLogueado);
    } else {
      this.nombreUsuario = 'Administrador';
      this.iniciales = 'AD';
    }
  }

  obtenerIniciales(nombre: string): string {
    return nombre.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }

  // ✅ Abre o cierra el menú flotante
  toggleMenu(event: Event) {
    event.preventDefault(); 
    event.stopPropagation(); // CRUCIAL: Evita que el clic cierre el menú inmediatamente
    this.menuAbierto = !this.menuAbierto;
    console.log("¿El menú se abrió?:", this.menuAbierto); // Para revisar en la consola con F12
  }

  // ✅ Cierra el menú si haces clic fuera de él
  @HostListener('document:click', ['$event'])
  clicFueraDelMenu(event: Event) {
    if (!this.eRef.nativeElement.contains(event.target)) {
      this.menuAbierto = false;
    }
  }

  // ✅ Función para cerrar sesión
  cerrarSesion() {
    localStorage.clear(); 
    this.router.navigate(['/login']); 
  }

  // ✅ Función para ir al perfil
  irAPerfil() {
    this.menuAbierto = false; // Cerramos el menú
    this.router.navigate(['/admin/perfil']); // Viajamos a la pantalla
  }
}