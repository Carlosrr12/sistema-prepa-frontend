import { Component, Input, Output, EventEmitter, inject, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import Swal, { SweetAlertOptions } from 'sweetalert2';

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
  semestres: number[] = [1];
  todosLosPagos: any[] = [];

  dropdownSemestreAbierto: boolean = false;
  dropdownMesAbierto: boolean = false;
  dropdownOportunidadAbierto: boolean = false;
  dropdownOportunidadEditarAbierto: boolean = false;

  meses = [
    { valor: 1,  nombre: 'Enero'      }, { valor: 2,  nombre: 'Febrero'    },
    { valor: 3,  nombre: 'Marzo'      }, { valor: 4,  nombre: 'Abril'      },
    { valor: 5,  nombre: 'Mayo'       }, { valor: 6,  nombre: 'Junio'      },
    { valor: 7,  nombre: 'Julio'      }, { valor: 8,  nombre: 'Agosto'     },
    { valor: 9,  nombre: 'Septiembre' }, { valor: 10, nombre: 'Octubre'    },
    { valor: 11, nombre: 'Noviembre'  }, { valor: 12, nombre: 'Diciembre'  }
  ];
  oportunidades = ['1ra Oportunidad', '2da Oportunidad', '3ra Oportunidad'];

  modalAgregarVisible: boolean = false;
  modalEditarVisible: boolean = false;
  modalPagarVisible: boolean = false;
  confirmDialog = { visible: false, titulo: '', mensaje: '', tipo: '', id: 0 };

  nuevoCobro: any = { concepto: '', monto: 0, oportunidad: '1ra Oportunidad', mes: 1, anio: 2026 };

  datosEdicion: any = {
    id: 0,
    concepto: '',
    monto: 0,
    fecha: '',
    folio: '',
    pagado: false,
    es_parcial: false,
    oportunidad: '1ra Oportunidad',
    categoria: ''
  };

  pagoSeleccionado: any = null;
  datosCobro = { fecha: '', folio: '', monto_recibido: 0 };

  // ══════════════════════════════════════════════════════════════
  //  HELPER CENTRAL DE SWEETALERT2 CON SOPORTE DE MODO OSCURO
  //  Detecta [data-theme='dark'] en el <html> o <body> y aplica
  //  estilos custom automáticamente en TODAS las alertas.
  // ══════════════════════════════════════════════════════════════
  private get esModoOscuro(): boolean {
    return (
      document.documentElement.getAttribute('data-theme') === 'dark' ||
      document.body.getAttribute('data-theme') === 'dark'
    );
  }

  private swal(opciones: SweetAlertOptions): Promise<any> {
    const oscuro = this.esModoOscuro;

    // Construimos el objeto final sin spread de uniones — evita TS2769
    const merged: SweetAlertOptions = Object.assign(
      {} as SweetAlertOptions,
      {
        background: oscuro ? '#0f172a' : '#ffffff',
        color:      oscuro ? '#e2e8f0' : '#0f172a',
        customClass: oscuro
          ? {
              popup:         'swal-dark-popup',
              title:         'swal-dark-title',
              htmlContainer: 'swal-dark-text',
              confirmButton: 'swal-dark-confirm',
              cancelButton:  'swal-dark-cancel',
            }
          : {
              popup:         'swal-light-popup',
              confirmButton: 'swal-btn-base',
              cancelButton:  'swal-btn-cancel-base',
            },
      } as SweetAlertOptions,
      opciones
    );

    return Swal.fire(merged);
  }

  // ── Atajos semánticos (evitan repetir iconos y colores) ──────

  private swalWarning(titulo: string, texto: string): Promise<any> {
    return this.swal({
      title: titulo,
      html: `<span>${texto}</span>`,
      icon: 'warning',
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#d97706',
      allowOutsideClick: false,   // no cierra al hacer clic afuera
      allowEscapeKey: false,      // no cierra con ESC
      showClass: { popup: 'swal-animate-in' },
      hideClass: { popup: 'swal-animate-out' },
    });
  }

  private swalSuccess(titulo: string, texto: string): Promise<any> {
    return this.swal({
      title: titulo,
      html: `<span>${texto}</span>`,
      icon: 'success',
      confirmButtonText: '¡Listo!',
      confirmButtonColor: '#2563eb',
      allowOutsideClick: false,
      allowEscapeKey: false,
      timer: 3500,
      timerProgressBar: true,
      showClass: { popup: 'swal-animate-in' },
      hideClass: { popup: 'swal-animate-out' },
    });
  }

  private swalError(titulo: string, texto: string): Promise<any> {
    return this.swal({
      title: titulo,
      html: `<span>${texto}</span>`,
      icon: 'error',
      confirmButtonText: 'Cerrar',
      confirmButtonColor: '#ef4444',
      allowOutsideClick: false,
      allowEscapeKey: false,
      showClass: { popup: 'swal-animate-in' },
      hideClass: { popup: 'swal-animate-out' },
    });
  }

  // ══════════════════════════════════════════════════════════════

  ngOnInit() {
    this.rolActual = this.auth.obtenerRol() || '';
    if (this.alumno) {
      const estatus  = (this.alumno.estatus || '').toUpperCase();
      const semActual = Number(this.alumno.semestre_actual || 1);
      this.semestreSeleccionado = semActual;

      if (estatus === 'EGRESADO') {
        this.semestres = [1, 2, 3, 4, 5, 6];
        this.semestreSeleccionado = 6;
      } else {
        this.semestres = Array.from({ length: semActual }, (_, i) => i + 1);
      }
    }
    this.cargarDatosIndividuales();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    this.dropdownSemestreAbierto       = false;
    this.dropdownMesAbierto            = false;
    this.dropdownOportunidadAbierto    = false;
    this.dropdownOportunidadEditarAbierto = false;
  }

  // ── Dropdowns ────────────────────────────────────────────────
  toggleDropdownSemestre() {
    this.dropdownSemestreAbierto = !this.dropdownSemestreAbierto;
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
    this.dropdownOportunidadEditarAbierto = false;
  }
  seleccionarSemestre(s: number) {
    this.semestreSeleccionado = s;
    this.dropdownSemestreAbierto = false;
  }

  toggleDropdownMes() {
    this.dropdownMesAbierto = !this.dropdownMesAbierto;
    this.dropdownSemestreAbierto = false;
    this.dropdownOportunidadAbierto = false;
    this.dropdownOportunidadEditarAbierto = false;
  }
  seleccionarMes(m: number) {
    this.nuevoCobro.mes = m;
    this.dropdownMesAbierto = false;
  }
  obtenerNombreMes(mesValor: number): string {
    const mes = this.meses.find(m => m.valor == mesValor);
    return mes ? mes.nombre : 'Mes';
  }

  toggleDropdownOportunidad() {
    this.dropdownOportunidadAbierto = !this.dropdownOportunidadAbierto;
    this.dropdownSemestreAbierto = false;
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadEditarAbierto = false;
  }
  seleccionarOportunidad(op: string) {
    this.nuevoCobro.oportunidad = op;
    this.dropdownOportunidadAbierto = false;
  }

  toggleDropdownOportunidadEditar() {
    this.dropdownOportunidadEditarAbierto = !this.dropdownOportunidadEditarAbierto;
    this.dropdownSemestreAbierto = false;
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
  }

  // ── Helpers ──────────────────────────────────────────────────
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
          this.todosLosPagos = res.filter(p =>
            p.pagado || Number(p.semestre) <= semActual
          );
        } else {
          this.todosLosPagos = res;
        }
      },
      error: (err) => console.error('Error cargando historial', err)
    });
  }

  get resumen() {
    const sum = (cat: string) =>
      this.todosLosPagos
        .filter(p => {
          const estado = this.getEstado(p);
          return p.categoria === cat && !p.pagado && estado !== 'futuro';
        })
        .reduce((acc, p) => acc + (p.restante !== undefined ? p.restante : p.monto), 0);

    return {
      ins:   sum('INSCRIPCION'),
      men:   sum('MENSUALIDAD'),
      ext:   sum('EEE'),
      total: sum('INSCRIPCION') + sum('MENSUALIDAD') + sum('EEE')
    };
  }

  get itemsAMostrar() {
    const catMap: any = { INS: 'INSCRIPCION', MEN: 'MENSUALIDAD', EXT: 'EEE' };
    const semBuscado = Number(this.semestreSeleccionado);
    return this.todosLosPagos.filter(
      p => p.categoria === catMap[this.categoriaActiva] && Number(p.semestre) === semBuscado
    );
  }

  get minHeightLista(): string {
    if (!this.dropdownSemestreAbierto) return '0px';
    const alturaMenu = Math.min(this.semestres.length * 39 + 12, 320);
    return `${alturaMenu}px`;
  }

  // ── Modal Agregar ─────────────────────────────────────────────
  abrirModalAgregar() {
    const hoy = new Date();
    this.nuevoCobro = {
      concepto: '',
      monto: '',
      oportunidad: '1ra Oportunidad',
      mes: hoy.getMonth() + 1,
      anio: hoy.getFullYear()
    };
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
    this.modalAgregarVisible = true;
  }

  guardarNuevoCobro() {
    const concepto = (this.nuevoCobro.concepto || '').trim();
    const monto    = Number(this.nuevoCobro.monto);

    if (!concepto) {
      this.swalWarning('Concepto requerido', 'Debes escribir un concepto para el cargo antes de guardar.');
      return;
    }
    if (!monto || monto <= 0) {
      this.swalWarning('Monto inválido', 'El monto del cargo debe ser mayor a $0.00 MXN.');
      return;
    }

    const payload = {
      matricula:   this.alumno.matricula,
      categoria:   this.categoriaActiva === 'INS' ? 'INSCRIPCION'
                 : this.categoriaActiva === 'MEN' ? 'MENSUALIDAD'
                 : 'EEE',
      semestre:    this.semestreSeleccionado,
      concepto,
      monto,
      oportunidad: this.nuevoCobro.oportunidad,
      mes:         Number(this.nuevoCobro.mes),
      anio:        Number(this.nuevoCobro.anio)
    };

    this.http.post(`${environment.apiUrl}/caja/crear`, payload).subscribe(() => {
      this.modalAgregarVisible = false;
      this.cargarDatosIndividuales();
    });
  }

  // ── Modal Editar ──────────────────────────────────────────────
  abrirModalEditar(pago: any) {
    this.datosEdicion = {
      id:          pago.id,
      concepto:    pago.concepto,
      monto:       pago.monto,
      fecha:       pago.fecha_raw || '',
      folio:       pago.folio || '',
      pagado:      pago.pagado,
      es_parcial:  pago.es_parcial,
      oportunidad: pago.oportunidad || '1ra Oportunidad',
      categoria:   pago.categoria
    };
    this.dropdownOportunidadEditarAbierto = false;
    this.modalEditarVisible = true;
  }

  guardarEdicion() {
    this.http.put(`${environment.apiUrl}/caja/pago/${this.datosEdicion.id}`, this.datosEdicion).subscribe(() => {
      this.modalEditarVisible = false;
      this.cargarDatosIndividuales();
    });
  }

  // ── Eliminar / Revertir ───────────────────────────────────────
  eliminarCobro(id: number) {
    this.confirmDialog = {
      visible: true,
      titulo:  '¿Eliminar este adeudo?',
      mensaje: 'Se borrará completamente del historial. Esta acción no se puede deshacer.',
      tipo:    'eliminar',
      id
    };
  }

  prepararPago(event: any, pago: any) {
    event.preventDefault();
    if (pago.pagado) {
      this.confirmDialog = {
        visible: true,
        titulo:  '¿Revertir pago?',
        mensaje: `¿Estás seguro de cancelar el pago de "${pago.concepto}"? El recibo volverá a estado de deuda.`,
        tipo:    'revertir',
        id:      pago.id
      };
      return;
    }
    this.pagoSeleccionado = pago;
    const hoy = new Date();
    this.datosCobro.fecha =
      `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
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

  // ── Confirmar cobro físico ────────────────────────────────────
  confirmarCobroFisico() {
    if (!this.datosCobro.monto_recibido || !this.datosCobro.fecha || !this.datosCobro.folio) {
      this.swalWarning(
        'Campos incompletos',
        'Para registrar el cobro necesitas ingresar el <b>Monto</b>, la <b>Fecha</b> y el <b>Folio</b> del recibo.'
      );
      return;
    }

    const payload = { id_pago: this.pagoSeleccionado.id, ...this.datosCobro };

    this.http.post(`${environment.apiUrl}/caja/registrar`, payload).subscribe({
      next: (res: any) => {
        this.modalPagarVisible = false;
        this.cargarDatosIndividuales();
        this.swalSuccess(
          '¡Pago Registrado!',
          res.message || 'El cobro se procesó correctamente y quedó vinculado al folio.'
        );
      },
      error: (err) => {
        this.swalError(
          'Error al registrar',
          err.error?.error || 'Ocurrió un problema al procesar el cobro. Verifica el folio e intenta de nuevo.'
        );
      }
    });
  }

  // ── Helpers de estado ─────────────────────────────────────────
  getEstado(p: any): string {
    if (p.pagado)     return 'pagado';
    if (p.es_parcial) return 'parcial';
    if (p.categoria === 'EEE' || p.categoria === 'EXT') return 'deuda';

    const semAlumno = Number(this.alumno?.semestre_actual || this.alumno?.semestre || 1);
    if (Number(p.semestre) < semAlumno) return 'deuda';
    if (p.categoria === 'INSCRIPCION' && Number(p.semestre) === semAlumno) return 'deuda';
    if (!p.mes || !p.anio) return 'futuro';

    const hoy = new Date();
    const diferenciaMeses =
      (p.anio - hoy.getFullYear()) * 12 + (p.mes - (hoy.getMonth() + 1));

    if (diferenciaMeses < 0)   return 'deuda';
    if (diferenciaMeses === 0) return hoy.getDate() <= 5 ? 'cerca' : 'deuda';
    return 'futuro';
  }

  getTextoEstado(p: any): string {
    const mapa: any = {
      pagado:  'Pagado',
      deuda:   'Vencido',
      cerca:   'Por Vencer',
      futuro:  'Pendiente',
      parcial: 'Abonado'
    };
    return mapa[this.getEstado(p)];
  }
}

/* import { Component, Input, Output, EventEmitter, inject, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import Swal from 'sweetalert2'; 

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
  semestres: number[] = [1];
  todosLosPagos: any[] = []; 

  dropdownSemestreAbierto: boolean = false;
  dropdownMesAbierto: boolean = false;
  dropdownOportunidadAbierto: boolean = false;

  meses = [
    { valor: 1, nombre: 'Enero' }, { valor: 2, nombre: 'Febrero' }, { valor: 3, nombre: 'Marzo' },
    { valor: 4, nombre: 'Abril' }, { valor: 5, nombre: 'Mayo' }, { valor: 6, nombre: 'Junio' },
    { valor: 7, nombre: 'Julio' }, { valor: 8, nombre: 'Agosto' }, { valor: 9, nombre: 'Septiembre' },
    { valor: 10, nombre: 'Octubre' }, { valor: 11, nombre: 'Noviembre' }, { valor: 12, nombre: 'Diciembre' }
  ];
  oportunidades = ['1ra Oportunidad', '2da Oportunidad', '3ra Oportunidad'];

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
      const semActual = Number(this.alumno.semestre_actual || 1);
      this.semestreSeleccionado = semActual;

      if (estatus === 'EGRESADO') {
        this.semestres = [1, 2, 3, 4, 5, 6];
        this.semestreSeleccionado = 6;
      } else if (this.esBajaOSuspendido()) {
        this.semestres = Array.from({ length: semActual }, (_, i) => i + 1);
      } else {
        // Activo: solo hasta el semestre actual
        this.semestres = Array.from({ length: semActual }, (_, i) => i + 1);
      }
    }
    this.cargarDatosIndividuales(); 
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    this.dropdownSemestreAbierto = false;
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
  }

  toggleDropdownSemestre() {
    this.dropdownSemestreAbierto = !this.dropdownSemestreAbierto;
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
  }
  seleccionarSemestre(s: number) {
    this.semestreSeleccionado = s;
    this.dropdownSemestreAbierto = false;
  }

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

  get minHeightLista(): string {
    if (!this.dropdownSemestreAbierto) return '0px';
    const alturaMenu = Math.min(this.semestres.length * 39 + 12, 320);
    return `${alturaMenu}px`;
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
      Swal.fire({
        title: 'Campos incompletos',
        text: 'Debes ingresar el Monto, Fecha y Folio obligatoriamente.',
        icon: 'warning',
        confirmButtonColor: '#d97706'
      });
      return;
    }

    const payload = { id_pago: this.pagoSeleccionado.id, ...this.datosCobro };
    
    this.http.post(`${environment.apiUrl}/caja/registrar`, payload).subscribe({
      next: (res: any) => {
        this.modalPagarVisible = false; 
        this.cargarDatosIndividuales();
        Swal.fire({
          title: '¡Pago Registrado!',
          text: res.message || 'El pago se procesó y vinculó al folio con éxito.',
          icon: 'success',
          confirmButtonColor: '#2563eb'
        });
      },
      error: (err) => {
        Swal.fire({
          title: 'Error con el Folio',
          text: err.error?.error || 'Ocurrió un problema al registrar el cobro.',
          icon: 'error',
          confirmButtonColor: '#ef4444'
        });
      }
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
 */