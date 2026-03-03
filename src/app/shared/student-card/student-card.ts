import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-student-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-card.html',
  styleUrls: ['./student-card.css']
})
export class StudentCardComponent {
  @Input() nombre: string = '';
  @Input() matricula: string = '';
  @Input() generacion: string = '';
  @Input() grupo: string = '';
  @Input() tieneAdeudo: boolean = true;
}