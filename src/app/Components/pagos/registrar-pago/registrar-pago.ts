import { Component, Input, Output, EventEmitter, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
// ✅ 1. IMPORTACIÓN DEL ENTORNO
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-registrar-pago',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './registrar-pago.html',
  styleUrl: './registrar-pago.css'
})
export class RegistrarPagoComponent implements OnInit {
  private http = inject(HttpClient);

  @Input() alumno: any = null; 
  @Output() cerrar = new EventEmitter<void>();

  categoriaActiva: 'INS' | 'MEN' | 'EXT' = 'MEN'; 
  semestreSeleccionado: number = 1; 
  semestres = [1, 2, 3, 4, 5, 6];
  todosLosPagos: any[] = []; 

  // MODALES
  modalAgregarVisible: boolean = false;
  modalEditarVisible: boolean = false;
  modalPagarVisible: boolean = false;
  
  nuevoCobro: any = { concepto: '', monto: 0, oportunidad: '1ra Oportunidad', periodo: '2026' };
  
  datosEdicion: any = { id: 0, concepto: '', monto: 0, fecha: '', folio: '', pagado: false };
  
  pagoSeleccionado: any = null;
  datosCobro = { fecha: '', folio: '' };

  ngOnInit() { this.cargarDatosIndividuales(); }

  // ✅ 2. CARGA DE HISTORIAL USANDO ENVIRONMENT
  cargarDatosIndividuales() {
    if (!this.alumno) return;
    this.http.get<any[]>(`${environment.apiUrl}/caja/historial/${this.alumno.matricula}`).subscribe({
      next: (res) => this.todosLosPagos = res,
      error: (err) => console.error("Error cargando historial", err)
    });
  }

  get resumen() {
    const sum = (cat: string) => this.todosLosPagos.filter(p => p.categoria === cat && !p.pagado).reduce((acc, p) => acc + p.monto, 0);
    return { ins: sum('INSCRIPCION'), men: sum('MENSUALIDAD'), ext: sum('EEE'), total: sum('INSCRIPCION') + sum('MENSUALIDAD') + sum('EEE') };
  }

  get itemsAMostrar() {
    const catMap: any = { 'INS': 'INSCRIPCION', 'MEN': 'MENSUALIDAD', 'EXT': 'EEE' };
    const semBuscado = Number(this.semestreSeleccionado); 
    return this.todosLosPagos.filter(p => p.categoria === catMap[this.categoriaActiva] && Number(p.semestre) === semBuscado);
  }

  // --- LÓGICA AGREGAR ---
  abrirModalAgregar() {
    this.nuevoCobro = { concepto: '', monto: '', oportunidad: '1ra Oportunidad', periodo: '2026' };
    this.modalAgregarVisible = true;
  }

  // ✅ 3. CREAR COBRO MANUAL USANDO ENVIRONMENT
  guardarNuevoCobro() {
    const payload = {
      matricula: this.alumno.matricula, 
      categoria: this.categoriaActiva === 'INS' ? 'INSCRIPCION' : (this.categoriaActiva === 'MEN' ? 'MENSUALIDAD' : 'EEE'),
      semestre: this.semestreSeleccionado, 
      concepto: this.nuevoCobro.concepto, 
      monto: this.nuevoCobro.monto
    };
    this.http.post(`${environment.apiUrl}/caja/crear`, payload).subscribe(() => {
      this.modalAgregarVisible = false; 
      this.cargarDatosIndividuales();
    });
  }

  // --- LÓGICA EDITAR Y ELIMINAR ---
  abrirModalEditar(pago: any) {
    this.datosEdicion = { 
      id: pago.id, concepto: pago.concepto, monto: pago.monto,
      fecha: pago.fecha_raw || '', folio: pago.folio || '', pagado: pago.pagado 
    };
    this.modalEditarVisible = true;
  }

  // ✅ 4. EDITAR PAGO USANDO ENVIRONMENT
  guardarEdicion() {
    this.http.put(`${environment.apiUrl}/caja/pago/${this.datosEdicion.id}`, this.datosEdicion).subscribe({
      next: () => {
        this.modalEditarVisible = false; 
        this.cargarDatosIndividuales();
      },
      error: (err) => console.error("Error editando", err)
    });
  }

  // ✅ 5. ELIMINAR COBRO USANDO ENVIRONMENT
  eliminarCobro(id: number) {
    if(confirm("¿Estás seguro de eliminar este adeudo?")) {
      this.http.delete(`${environment.apiUrl}/caja/pago/${id}`).subscribe(() => this.cargarDatosIndividuales());
    }
  }

  // --- LÓGICA ASENTAR PAGO (Toggle) ---
  prepararPago(event: any, pago: any) {
    event.preventDefault(); 
    
    if (pago.pagado) {
      const confirma = confirm(`¿Estás seguro de cancelar el pago de ${pago.concepto}? \nSe borrará la fecha y el folio registrados.`);
      if (confirma) {
        // ✅ 6. REVERTIR PAGO USANDO ENVIRONMENT
        this.http.put(`${environment.apiUrl}/caja/revertir/${pago.id}`, {}).subscribe(() => {
          this.cargarDatosIndividuales(); 
        });
      }
      return; 
    }
    
    this.pagoSeleccionado = pago;
    this.datosCobro.fecha = ''; 
    this.datosCobro.folio = ''; 
    this.modalPagarVisible = true;
  }

  // ✅ 7. REGISTRAR PAGO FÍSICO USANDO ENVIRONMENT
  confirmarCobroFisico() {
    if(!this.datosCobro.fecha || !this.datosCobro.folio) {
      alert("Debes ingresar la Fecha y el Folio obligatoriamente."); return;
    }
    const payload = { 
      id_pago: this.pagoSeleccionado.id, 
      fecha: this.datosCobro.fecha, 
      folio: this.datosCobro.folio 
    };
    this.http.post(`${environment.apiUrl}/caja/registrar`, payload).subscribe(() => {
      this.modalPagarVisible = false; 
      this.cargarDatosIndividuales();
    });
  }
}


/* import { Component, Input, Output, EventEmitter, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-registrar-pago',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './registrar-pago.html',
  styleUrl: './registrar-pago.css'
})
export class RegistrarPagoComponent implements OnInit {
  private http = inject(HttpClient);

  @Input() alumno: any = null; 
  @Output() cerrar = new EventEmitter<void>();

  categoriaActiva: 'INS' | 'MEN' | 'EXT' = 'MEN'; 
  semestreSeleccionado: number = 1; 
  semestres = [1, 2, 3, 4, 5, 6];
  todosLosPagos: any[] = []; 

  // MODALES
  modalAgregarVisible: boolean = false;
  modalEditarVisible: boolean = false;
  modalPagarVisible: boolean = false;
  
  nuevoCobro: any = { concepto: '', monto: 0, oportunidad: '1ra Oportunidad', periodo: '2026' };
  
  // ✅ Se agregaron fecha, folio y pagado para poder editarlos si ya se cobró
  datosEdicion: any = { id: 0, concepto: '', monto: 0, fecha: '', folio: '', pagado: false };
  
  pagoSeleccionado: any = null;
  datosCobro = { fecha: '', folio: '' };

  ngOnInit() { this.cargarDatosIndividuales(); }

  cargarDatosIndividuales() {
    if (!this.alumno) return;
    this.http.get<any[]>(`http://localhost:5000/caja/historial/${this.alumno.matricula}`).subscribe({
      next: (res) => this.todosLosPagos = res,
      error: (err) => console.error("Error", err)
    });
  }

  get resumen() {
    const sum = (cat: string) => this.todosLosPagos.filter(p => p.categoria === cat && !p.pagado).reduce((acc, p) => acc + p.monto, 0);
    return { ins: sum('INSCRIPCION'), men: sum('MENSUALIDAD'), ext: sum('EEE'), total: sum('INSCRIPCION') + sum('MENSUALIDAD') + sum('EEE') };
  }

  get itemsAMostrar() {
    const catMap: any = { 'INS': 'INSCRIPCION', 'MEN': 'MENSUALIDAD', 'EXT': 'EEE' };
    const semBuscado = Number(this.semestreSeleccionado); 
    return this.todosLosPagos.filter(p => p.categoria === catMap[this.categoriaActiva] && Number(p.semestre) === semBuscado);
  }

  // --- LÓGICA AGREGAR ---
  abrirModalAgregar() {
    this.nuevoCobro = { concepto: '', monto: '', oportunidad: '1ra Oportunidad', periodo: '2026' };
    this.modalAgregarVisible = true;
  }

  guardarNuevoCobro() {
    const payload = {
      matricula: this.alumno.matricula, categoria: this.categoriaActiva === 'INS' ? 'INSCRIPCION' : (this.categoriaActiva === 'MEN' ? 'MENSUALIDAD' : 'EEE'),
      semestre: this.semestreSeleccionado, concepto: this.nuevoCobro.concepto, monto: this.nuevoCobro.monto
    };
    this.http.post('http://localhost:5000/caja/crear', payload).subscribe(() => {
      this.modalAgregarVisible = false; this.cargarDatosIndividuales();
    });
  }

  // --- LÓGICA EDITAR Y ELIMINAR ---
  abrirModalEditar(pago: any) {
    this.datosEdicion = { 
      id: pago.id, concepto: pago.concepto, monto: pago.monto,
      fecha: pago.fecha_raw || '', folio: pago.folio || '', pagado: pago.pagado 
    };
    this.modalEditarVisible = true;
  }

  guardarEdicion() {
    this.http.put(`http://localhost:5000/caja/pago/${this.datosEdicion.id}`, this.datosEdicion).subscribe(() => {
      this.modalEditarVisible = false; this.cargarDatosIndividuales();
    });
  }

  eliminarCobro(id: number) {
    if(confirm("¿Estás seguro de eliminar este adeudo?")) {
      this.http.delete(`http://localhost:5000/caja/pago/${id}`).subscribe(() => this.cargarDatosIndividuales());
    }
  }

  // --- LÓGICA ASENTAR PAGO (Toggle) ---
  prepararPago(event: any, pago: any) {
    event.preventDefault(); 
    
    // ✅ LA MAGIA: Si ya estaba pagado, la secretaria quiere APAGARLO
    if (pago.pagado) {
      const confirma = confirm(`¿Estás seguro de cancelar el pago de ${pago.concepto}? \nSe borrará la fecha y el folio registrados.`);
      if (confirma) {
        this.http.put(`http://localhost:5000/caja/revertir/${pago.id}`, {}).subscribe(() => {
          this.cargarDatosIndividuales(); // Recarga la tabla
        });
      }
      return; 
    }
    
    this.pagoSeleccionado = pago;
    this.datosCobro.fecha = ''; 
    this.datosCobro.folio = ''; 
    this.modalPagarVisible = true;
  }

  confirmarCobroFisico() {
    if(!this.datosCobro.fecha || !this.datosCobro.folio) {
      alert("Debes ingresar la Fecha y el Folio obligatoriamente."); return;
    }
    const payload = { id_pago: this.pagoSeleccionado.id, fecha: this.datosCobro.fecha, folio: this.datosCobro.folio };
    this.http.post('http://localhost:5000/caja/registrar', payload).subscribe(() => {
      this.modalPagarVisible = false; this.cargarDatosIndividuales();
    });
  }
}
 */
