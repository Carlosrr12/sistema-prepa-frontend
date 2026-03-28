import { Component, Input, Output, EventEmitter, inject, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-registrar-pago',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './registrar-pago.html',
  styleUrl: './registrar-pago.css'
})
export class RegistrarPagoComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService); 

  @Input() alumno: any = null; 
  @Output() cerrar = new EventEmitter<void>();

  rolActual: string = ''; 

  categoriaActiva: 'INS' | 'MEN' | 'EXT' = 'MEN'; 
  semestreSeleccionado: number = 1; 
  semestres: number[] = [1, 2, 3, 4, 5, 6];
  todosLosPagos: any[] = []; 

  // 🔥 VARIABLES PARA TUS MENÚS DESPLEGABLES PERSONALIZADOS
  dropdownSemestreAbierto: boolean = false;
  dropdownMesAbierto: boolean = false;
  dropdownOportunidadAbierto: boolean = false;

  // Catálogos para iterar en los menús
  meses = [
    { valor: 1, nombre: 'Enero' }, { valor: 2, nombre: 'Febrero' }, { valor: 3, nombre: 'Marzo' },
    { valor: 4, nombre: 'Abril' }, { valor: 5, nombre: 'Mayo' }, { valor: 6, nombre: 'Junio' },
    { valor: 7, nombre: 'Julio' }, { valor: 8, nombre: 'Agosto' }, { valor: 9, nombre: 'Septiembre' },
    { valor: 10, nombre: 'Octubre' }, { valor: 11, nombre: 'Noviembre' }, { valor: 12, nombre: 'Diciembre' }
  ];
  oportunidades = ['1ra Oportunidad', '2da Oportunidad', '3ra Oportunidad'];

  // MODALES Y ALERTAS
  modalAgregarVisible: boolean = false;
  modalEditarVisible: boolean = false;
  modalPagarVisible: boolean = false;
  confirmDialog = { visible: false, titulo: '', mensaje: '', tipo: '', id: 0 };
  
  nuevoCobro: any = { concepto: '', monto: 0, oportunidad: '1ra Oportunidad', mes: 1, anio: 2026 };
  datosEdicion: any = { id: 0, concepto: '', monto: 0, fecha: '', folio: '', pagado: false, es_parcial: false };
  pagoSeleccionado: any = null;
  datosCobro = { fecha: '', folio: '', monto_recibido: 0 };

  ngOnInit() { 
    this.rolActual = this.auth.obtenerRol() || ''; 
    if (this.alumno) {
      const estatus = (this.alumno.estatus || '').toUpperCase();
      this.semestreSeleccionado = Number(this.alumno.semestre_actual || 1);
      
      if (estatus === 'EGRESADO') {
        this.semestres = [1, 2, 3, 4, 5, 6];
        this.semestreSeleccionado = 6; 
      } else if (this.esBajaOSuspendido()) {
        this.semestres = Array.from({length: this.semestreSeleccionado}, (_, i) => i + 1);
      } else {
        this.semestres = [1, 2, 3, 4, 5, 6];
      }
    }
    this.cargarDatosIndividuales(); 
  }

  // ✅ HOSTLISTENER IGUAL AL DE TU CAJA-ADMIN
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    this.dropdownSemestreAbierto = false;
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
  }

  // ✅ LÓGICA DEL DROPDOWN DE SEMESTRES
  toggleDropdownSemestre() {
    this.dropdownSemestreAbierto = !this.dropdownSemestreAbierto;
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
  }
  seleccionarSemestre(s: number) {
    this.semestreSeleccionado = s;
    this.dropdownSemestreAbierto = false;
  }

  // ✅ LÓGICA DEL DROPDOWN DE MESES
  toggleDropdownMes() {
    this.dropdownMesAbierto = !this.dropdownMesAbierto;
    this.dropdownSemestreAbierto = false;
    this.dropdownOportunidadAbierto = false;
  }
  seleccionarMes(m: number) {
    this.nuevoCobro.mes = m;
    this.dropdownMesAbierto = false;
  }
  obtenerNombreMes(mesValor: number): string {
    const mes = this.meses.find(m => m.valor == mesValor);
    return mes ? mes.nombre : 'Mes';
  }

  // ✅ LÓGICA DEL DROPDOWN DE OPORTUNIDADES
  toggleDropdownOportunidad() {
    this.dropdownOportunidadAbierto = !this.dropdownOportunidadAbierto;
    this.dropdownSemestreAbierto = false;
    this.dropdownMesAbierto = false;
  }
  seleccionarOportunidad(op: string) {
    this.nuevoCobro.oportunidad = op;
    this.dropdownOportunidadAbierto = false;
  }

  esBajaOSuspendido(): boolean {
    if (!this.alumno || !this.alumno.estatus) return false;
    const estatus = this.alumno.estatus.toUpperCase();
    return ['BAJA', 'SUSPENDIDO'].includes(estatus);
  }

  cargarDatosIndividuales() {
    if (!this.alumno) return;
    this.http.get<any[]>(`${environment.apiUrl}/caja/historial/${this.alumno.matricula}`).subscribe({
      next: (res) => {
        if (this.esBajaOSuspendido()) {
          const semActual = Number(this.alumno.semestre_actual || 1);
          this.todosLosPagos = res.filter(p => {
            return p.pagado || Number(p.semestre) <= semActual;
          });
        } else {
          this.todosLosPagos = res;
        }
      },
      error: (err) => console.error("Error cargando historial", err)
    });
  }

  get resumen() {
    const sum = (cat: string) => this.todosLosPagos
      .filter(p => {
        const estado = this.getEstado(p);
        return p.categoria === cat && !p.pagado && estado !== 'futuro';
      })
      .reduce((acc, p) => acc + (p.restante !== undefined ? p.restante : p.monto), 0);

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
    const hoy = new Date();
    this.nuevoCobro = { 
      concepto: '', monto: '', oportunidad: '1ra Oportunidad',
      mes: hoy.getMonth() + 1, anio: hoy.getFullYear()
    };
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
    this.modalAgregarVisible = true;
  }

  guardarNuevoCobro() {
    const payload = {
      matricula: this.alumno.matricula, 
      categoria: this.categoriaActiva === 'INS' ? 'INSCRIPCION' : (this.categoriaActiva === 'MEN' ? 'MENSUALIDAD' : 'EEE'),
      semestre: this.semestreSeleccionado, 
      concepto: this.nuevoCobro.concepto,
      monto: this.nuevoCobro.monto,
      oportunidad: this.nuevoCobro.oportunidad,
      mes: Number(this.nuevoCobro.mes),
      anio: Number(this.nuevoCobro.anio)
    };
    this.http.post(`${environment.apiUrl}/caja/crear`, payload).subscribe(() => {
      this.modalAgregarVisible = false; 
      this.cargarDatosIndividuales();
    });
  }

  abrirModalEditar(pago: any) {
    this.datosEdicion = { 
      id: pago.id, concepto: pago.concepto, monto: pago.monto,
      fecha: pago.fecha_raw || '', folio: pago.folio || '', pagado: pago.pagado, es_parcial: pago.es_parcial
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
    this.confirmDialog = { visible: true, titulo: '¿Eliminar este adeudo?', mensaje: 'Se borrará completamente del historial. Esta acción no se puede deshacer.', tipo: 'eliminar', id: id };
  }

  prepararPago(event: any, pago: any) {
    event.preventDefault(); 
    if (pago.pagado) {
      this.confirmDialog = { visible: true, titulo: '¿Revertir pago?', mensaje: `¿Estás seguro de cancelar el pago de "${pago.concepto}"? El recibo volverá a estado de deuda.`, tipo: 'revertir', id: pago.id };
      return; 
    }
    this.pagoSeleccionado = pago;
    const hoy = new Date();
    this.datosCobro.fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`; 
    this.datosCobro.folio = ''; 
    this.datosCobro.monto_recibido = pago.restante !== undefined ? pago.restante : pago.monto; 
    this.modalPagarVisible = true;
  }

  ejecutarConfirmacion() {
    if (this.confirmDialog.tipo === 'eliminar') {
      this.http.delete(`${environment.apiUrl}/caja/pago/${this.confirmDialog.id}`).subscribe(() => {
        this.confirmDialog.visible = false;
        this.cargarDatosIndividuales();
      });
    } else if (this.confirmDialog.tipo === 'revertir') {
      this.http.put(`${environment.apiUrl}/caja/revertir/${this.confirmDialog.id}`, {}).subscribe(() => {
        this.confirmDialog.visible = false;
        this.cargarDatosIndividuales();
      });
    }
  }

  confirmarCobroFisico() {
    if(!this.datosCobro.fecha || !this.datosCobro.folio || !this.datosCobro.monto_recibido) {
      alert("Debes ingresar el Monto, Fecha y Folio obligatoriamente."); return;
    }
    const payload = { id_pago: this.pagoSeleccionado.id, ...this.datosCobro };
    this.http.post(`${environment.apiUrl}/caja/registrar`, payload).subscribe(() => {
      this.modalPagarVisible = false; 
      this.cargarDatosIndividuales();
    });
  }

  getEstado(p: any): string {
    if (p.pagado) return 'pagado'; 
    if (p.es_parcial) return 'parcial'; 
    if (p.categoria === 'EEE' || p.categoria === 'EXT') return 'deuda';

    const semAlumno = Number(this.alumno?.semestre_actual || this.alumno?.semestre || 1);
    if (Number(p.semestre) < semAlumno) return 'deuda'; 
    if (p.categoria === 'INSCRIPCION' && Number(p.semestre) === semAlumno) return 'deuda';
    if (!p.mes || !p.anio) return 'futuro'; 

    const hoy = new Date();
    const diferenciaMeses = (p.anio - hoy.getFullYear()) * 12 + (p.mes - (hoy.getMonth() + 1));

    if (diferenciaMeses < 0) return 'deuda'; 
    if (diferenciaMeses === 0) return hoy.getDate() <= 5 ? 'cerca' : 'deuda'; 
    return 'futuro'; 
  }

  getTextoEstado(p: any): string {
    const mapa: any = { 'pagado': 'Pagado', 'deuda': 'Vencido', 'cerca': 'Por Vencer', 'futuro': 'Pendiente', 'parcial': 'Abonado' };
    return mapa[this.getEstado(p)];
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
