import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
// Asegúrate de que la ruta apunte correctamente a tu servicio de autenticación
import { AuthService } from '../../core/services/auth.service'; 

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class FooterComponent implements OnInit {
  private auth = inject(AuthService);
  
  rolActual: string = '';

  ngOnInit() {
    // Obtenemos el rol del usuario en cuanto el footer se carga en pantalla
    this.rolActual = this.auth.obtenerRol() || '';
  }
}