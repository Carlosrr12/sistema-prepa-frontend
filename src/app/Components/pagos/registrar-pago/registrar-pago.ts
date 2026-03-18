import { Component, Input, Output, EventEmitter, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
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
  
  nuevoCobro: any = { concepto: '', monto: 0, oportunidad: '1ra Oportunidad' };
  datosEdicion: any = { id: 0, concepto: '', monto: 0, fecha: '', folio: '', pagado: false };
  
  pagoSeleccionado: any = null;
  datosCobro = { fecha: '', folio: '' };

  ngOnInit() { 
    this.cargarDatosIndividuales(); 
    // Sincronizar el semestre del selector con el semestre actual del alumno al abrir
    if (this.alumno) {
      this.semestreSeleccionado = Number(this.alumno.semestre_actual || 1);
    }
  }

  cargarDatosIndividuales() {
    if (!this.alumno) return;
    this.http.get<any[]>(`${environment.apiUrl}/caja/historial/${this.alumno.matricula}`).subscribe({
      next: (res) => this.todosLosPagos = res,
      error: (err) => console.error("Error cargando historial", err)
    });
  }

  // 🔥 GETTER CORREGIDO: Suma solo lo que ya venció o está por vencer 🔥
  get resumen() {
    const sum = (cat: string) => this.todosLosPagos
      .filter(p => {
        const estado = this.getEstado(p);
        // Filtramos: que sea de la categoría Y que NO esté pagado Y que NO sea del futuro
        return p.categoria === cat && !p.pagado && estado !== 'futuro';
      })
      .reduce((acc, p) => acc + p.monto, 0);

    return { 
      ins: sum('INSCRIPCION'), 
      men: sum('MENSUALIDAD'), 
      ext: sum('EEE'), 
      total: sum('INSCRIPCION') + sum('MENSUALIDAD') + sum('EEE') 
    };
  }

  get itemsAMostrar() {
    const catMap: any = { 'INS': 'INSCRIPCION', 'MEN': 'MENSUALIDAD', 'EXT': 'EEE' };
    const semBuscado = Number(this.semestreSeleccionado); 
    return this.todosLosPagos.filter(p => p.categoria === catMap[this.categoriaActiva] && Number(p.semestre) === semBuscado);
  }

  abrirModalAgregar() {
    this.nuevoCobro = { concepto: '', monto: '', oportunidad: '1ra Oportunidad' };
    this.modalAgregarVisible = true;
  }

  guardarNuevoCobro() {
    const payload = {
      matricula: this.alumno.matricula, 
      categoria: this.categoriaActiva === 'INS' ? 'INSCRIPCION' : (this.categoriaActiva === 'MEN' ? 'MENSUALIDAD' : 'EEE'),
      semestre: this.semestreSeleccionado, 
      concepto: this.nuevoCobro.concept, 
      monto: this.nuevoCobro.monto,
      oportunidad: this.nuevoCobro.oportunidad
    };
    this.http.post(`${environment.apiUrl}/caja/crear`, payload).subscribe(() => {
      this.modalAgregarVisible = false; 
      this.cargarDatosIndividuales();
    });
  }

  abrirModalEditar(pago: any) {
    this.datosEdicion = { 
      id: pago.id, concepto: pago.concepto, monto: pago.monto,
      fecha: pago.fecha_raw || '', folio: pago.folio || '', pagado: pago.pagado 
    };
    this.modalEditarVisible = true;
  }

  guardarEdicion() {
    this.http.put(`${environment.apiUrl}/caja/pago/${this.datosEdicion.id}`, this.datosEdicion).subscribe(() => {
      this.modalEditarVisible = false; 
      this.cargarDatosIndividuales();
    });
  }

  eliminarCobro(id: number) {
    if(confirm("¿Estás seguro de eliminar este adeudo?")) {
      this.http.delete(`${environment.apiUrl}/caja/pago/${id}`).subscribe(() => this.cargarDatosIndividuales());
    }
  }

  prepararPago(event: any, pago: any) {
    event.preventDefault(); 
    if (pago.pagado) {
      if (confirm(`¿Estás seguro de cancelar el pago de ${pago.concepto}?`)) {
        this.http.put(`${environment.apiUrl}/caja/revertir/${pago.id}`, {}).subscribe(() => {
          this.cargarDatosIndividuales(); 
        });
      }
      return; 
    }
    this.pagoSeleccionado = pago;
    this.datosCobro.fecha = new Date().toISOString().split('T')[0]; 
    this.datosCobro.folio = ''; 
    this.modalPagarVisible = true;
  }

  confirmarCobroFisico() {
    if(!this.datosCobro.fecha || !this.datosCobro.folio) {
      alert("Debes ingresar la Fecha y el Folio obligatoriamente."); return;
    }
    const payload = { id_pago: this.pagoSeleccionado.id, ...this.datosCobro };
    this.http.post(`${environment.apiUrl}/caja/registrar`, payload).subscribe(() => {
      this.modalPagarVisible = false; 
      this.cargarDatosIndividuales();
    });
  }

  getEstado(p: any): string {
    if (p.pagado) return 'pagado'; 

    if (p.categoria === 'EEE' || p.categoria === 'EXT') return 'deuda';

    const semAlumno = Number(this.alumno?.semestre_actual || this.alumno?.semestre || 1);
    
    if (Number(p.semestre) < semAlumno) {
      return 'deuda'; 
    }

    if (!p.mes || !p.anio) return 'futuro'; 

    const hoy = new Date();
    const mesActual = hoy.getMonth() + 1; 
    const anioActual = hoy.getFullYear();
    const diaActual = hoy.getDate();

    const diferenciaMeses = (p.anio - anioActual) * 12 + (p.mes - mesActual);

    if (diferenciaMeses < 0) return 'deuda'; 
    if (diferenciaMeses === 0) return 'cerca'; 
    if (diferenciaMeses === 1 && diaActual >= 20) return 'cerca'; 
    return 'futuro'; 
  }

  getTextoEstado(p: any): string {
    const estado = this.getEstado(p);
    const mapa: any = { 'pagado': 'Pagado', 'deuda': 'Vencido', 'cerca': 'Por Vencer', 'futuro': 'Pendiente' };
    return mapa[estado];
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
