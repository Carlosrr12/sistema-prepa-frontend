import { Component, inject, OnInit, HostListener } from '@angular/core';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../../header/header";
import { FooterComponent } from "../../footer/footer";
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-alumno-layout',
  standalone: true,
  imports: [RouterModule, CommonModule, HeaderComponent, FooterComponent], 
  templateUrl: './alumno-layout.html',
  styleUrls: ['./alumno-layout.css']
})
export class AlumnoLayoutComponent implements OnInit {
  private router = inject(Router);
  isCollapsed: boolean = window.innerWidth <= 768;

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      if (window.innerWidth <= 768) this.isCollapsed = true;
    });
  }

  @HostListener('window:resize')
  onResize() {
    this.isCollapsed = window.innerWidth <= 768;
  }

  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
  }
}