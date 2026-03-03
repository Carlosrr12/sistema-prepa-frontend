import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-student-filter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-filter.html',
  styleUrls: ['./student-filter.css']
})
export class StudentFilterComponent {
  // Evento que enviará los filtros al Dashboard
  @Output() onFilter = new EventEmitter<any>();

  filtros = {
    busqueda: '',
    generacion: '',
    grupo: ''
  };

  // Estos datos vendrán de tu base de datos después
  generaciones = ['2023-2026', '2024-2027', '2025-2028'];
  grupos = ['A', 'B', 'C'];

  aplicarFiltros() {
    this.onFilter.emit(this.filtros);
  }
}