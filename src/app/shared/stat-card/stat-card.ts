import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stat-card.html',
  styleUrls: ['./stat-card.css']
})
export class StatCardComponent {
  // @Input permite que el Dashboard le mande estos datos
  @Input() titulo: string = '';
  @Input() valor: string | number = 0;
  @Input() icono: string = ''; 
  @Input() colorFondoIcono: string = '#f0f2f5'; 
}