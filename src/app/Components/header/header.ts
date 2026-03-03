import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrls: ['./header.css']
})
export class HeaderComponent implements OnInit {
  nombreUsuario: string = '';
  iniciales: string = '';

  ngOnInit() {
    // Obtenemos los datos guardados al hacer Login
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
}