import { Component, inject, OnInit, HostListener } from '@angular/core';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../../header/header";
import { FooterComponent } from "../../footer/footer";
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-alumno-layout',
  standalone: true,
  imports: [
    RouterModule,
    CommonModule,
    HeaderComponent,
    FooterComponent
  ],
  templateUrl: './alumno-layout.html',
  styleUrls: ['./alumno-layout.css']
})
export class AlumnoLayoutComponent implements OnInit {

  private router = inject(Router);

  // 🔥 Inicia colapsado
  isCollapsed: boolean = true;

  ngOnInit(): void {

    // 🔥 Si entra desde celular queda oculto totalmente
    if (window.innerWidth <= 768) {
      this.isCollapsed = true;
    }

    // 🔥 Cierra automáticamente en navegación móvil
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd)
      )
      .subscribe(() => {
        this.cerrarMenuMovil();
      });
  }

  // 🔥 Responsive automático
  @HostListener('window:resize')
  onResize(): void {

    // Celular → oculto
    if (window.innerWidth <= 768) {
      this.isCollapsed = true;
    }
  }

  // 🔥 Toggle sidebar
  toggleSidebar(): void {
    this.isCollapsed = !this.isCollapsed;
  }

  // 🔥 Cierra menú después de navegar en móvil
  cerrarMenuMovil(): void {
    if (window.innerWidth <= 768) {
      this.isCollapsed = true;
    }
  }

}