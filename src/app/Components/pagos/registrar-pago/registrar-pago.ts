import { Component, Input, Output, EventEmitter, inject, OnInit, HostListener, ViewChild, ElementRef } from '@angular/core';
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

  @ViewChild('inputConcepto') inputConcepto!: ElementRef;
  @ViewChild('inputMonto') inputMonto!: ElementRef;
  @ViewChild('dropOportunidad') dropOportunidad!: ElementRef;

  rolActual: string = '';

  categoriaActiva: 'INS' | 'MEN' | 'EXT' = 'MEN';
  isAnimating: boolean = false;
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
  oportunidades = ['Reg. Oportunidad', '1ra Oportunidad', '2da Oportunidad', '3ra Oportunidad'];

  modalAgregarVisible: boolean = false;
  modalEditarVisible: boolean = false;
  modalPagarVisible: boolean = false;
  confirmDialog = { visible: false, titulo: '', mensaje: '', tipo: '', id: 0 };

  // 🔥 NUEVOS CANDADOS ANTI-DOBLE-CLIC
  procesandoPago: boolean = false;
  procesandoGuardar: boolean = false;
  procesandoEdicion: boolean = false;

  nuevoCobro: any = { concepto: '', monto: 0, oportunidad: '', mes: 1, anio: 2026 };

  datosEdicion: any = {
    id: 0,
    concepto: '',
    monto: 0,
    fecha: '',
    folio: '',
    pagado: false,
    es_parcial: false,
    oportunidad: '',
    categoria: ''
  };

  pagoSeleccionado: any = null;
  datosCobro = { fecha: '', folio: '', monto_recibido: 0 };

  abreviarOportunidad(op: string): string {
    const mapa: any = {
      'Reg. Oportunidad': 'Reg. Op.',
      '1ra Oportunidad': '1ra Op.',
      '2da Oportunidad': '2da Op.',
      '3ra Oportunidad': '3ra Op.'
    };
    return mapa[op] || op;
  }

  private get esModoOscuro(): boolean {
    return (
      document.documentElement.getAttribute('data-theme') === 'dark' ||
      document.body.getAttribute('data-theme') === 'dark'
    );
  }

  private swal(opciones: SweetAlertOptions): Promise<any> {
    const oscuro = this.esModoOscuro;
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

  private swalWarning(titulo: string, texto: string): Promise<any> {
    return this.swal({
      title: titulo,
      html: `<span>${texto}</span>`,
      icon: 'warning',
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#d97706',
      allowOutsideClick: false,
      allowEscapeKey: false,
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

  cambiarCategoria(categoria: 'INS' | 'MEN' | 'EXT') {
    if (this.categoriaActiva !== categoria) {
      this.categoriaActiva = categoria;
      this.isAnimating = false;
      setTimeout(() => {
        this.isAnimating = true;
      }, 10);
    }
  }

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
    // 🔥 ELIMINADO: this.intentarGuardarNuevoCobro(); 
    // Ahora el usuario debe presionar Enter manualmente o hacer clic en guardar.
  }

  toggleDropdownOportunidadEditar() {
    this.dropdownOportunidadEditarAbierto = !this.dropdownOportunidadEditarAbierto;
    this.dropdownSemestreAbierto = false;
    this.dropdownMesAbierto = false;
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
        if (this.esBajaOSuspendido() && this.alumno.fecha_baja) {
          const fechaBajaObj = new Date(this.alumno.fecha_baja + 'T00:00:00');
          const corteAño = fechaBajaObj.getFullYear();
          const corteMes = fechaBajaObj.getMonth() + 1;
          
          this.todosLosPagos = res.filter(p => {
            if (p.pagado || p.es_parcial || p.estado === 'EXENTO') return true; 
            if (p.categoria === 'MENSUALIDAD' && p.mes && p.anio) {
              return !(p.anio > corteAño || (p.anio === corteAño && p.mes > corteMes));
            }
            return true;
          });
        } else {
          this.todosLosPagos = res;
        }
        this.todosLosPagos.sort((a, b) => a.semestre - b.semestre || (a.mes || 0) - (b.mes || 0));
      },
      error: (err) => console.error('Error cargando historial', err)
    });
  }

  get resumen() {
    const sum = (cat: string) =>
      this.todosLosPagos
        .filter(p => {
          const estado = this.getEstado(p);
          return p.categoria === cat && !p.pagado && estado !== 'futuro' && estado !== 'exento';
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
      oportunidad: '',
      mes: hoy.getMonth() + 1,
      anio: hoy.getFullYear()
    };
    this.dropdownMesAbierto = false;
    this.dropdownOportunidadAbierto = false;
    this.modalAgregarVisible = true;

    setTimeout(() => {
      if (this.inputConcepto) {
        this.inputConcepto.nativeElement.focus();
      }
    }, 100);
  }

  manejarEnterMonto() {
    if (this.categoriaActiva === 'EXT' && this.dropOportunidad) {
      this.dropOportunidad.nativeElement.focus();
    } else {
      this.intentarGuardarNuevoCobro();
    }
  }

  intentarGuardarNuevoCobro() {
    if (this.procesandoGuardar) return; // 🔥 Seguridad
    if (!this.nuevoCobro.concepto || this.nuevoCobro.monto <= 0) return;
    
    if (this.categoriaActiva === 'EXT' && !this.nuevoCobro.oportunidad) {
      this.dropOportunidad.nativeElement.focus(); 
      this.dropdownOportunidadAbierto = true; 
      return; 
    }

    this.guardarNuevoCobro();
  }

  guardarNuevoCobro() {
    if (this.procesandoGuardar) return; // 🔥 Evitar peticiones dobles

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
    if (this.categoriaActiva === 'EXT' && !this.nuevoCobro.oportunidad) {
      this.swalWarning('Oportunidad requerida', 'Debes seleccionar la oportunidad (ej: 1ra Op, REG, etc.)');
      return;
    }

    this.procesandoGuardar = true; // 🔥 Encendemos el loader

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

    this.http.post(`${environment.apiUrl}/caja/crear`, payload).subscribe({
      next: () => {
        this.procesandoGuardar = false; // 🔥 Apagamos loader
        this.modalAgregarVisible = false;
        this.cargarDatosIndividuales();
        this.swalSuccess('¡Cargo Agregado!', `El cargo <b>${concepto}</b> fue registrado correctamente.`);
      },
      error: (err) => {
        this.procesandoGuardar = false; // 🔥 Apagamos loader
        this.swalError('Error al guardar', err.error?.error || 'No se pudo registrar el cargo. Intenta de nuevo.');
      }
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
      oportunidad: pago.oportunidad || 'Reg. Oportunidad',
      categoria:   pago.categoria
    };
    this.dropdownOportunidadEditarAbierto = false;
    this.modalEditarVisible = true;
  }

  guardarEdicion() {
    if (this.procesandoEdicion) return; // 🔥 Seguridad anti-doble-clic

    // Validaciones básicas antes de enviar
    if (!this.datosEdicion.concepto || this.datosEdicion.monto <= 0) return;

    this.procesandoEdicion = true; // 🔥 Encendemos loader

    this.http.put(`${environment.apiUrl}/caja/pago/${this.datosEdicion.id}`, this.datosEdicion).subscribe({
      next: () => {
        this.procesandoEdicion = false;
        this.modalEditarVisible = false;
        this.cargarDatosIndividuales();
        this.swalSuccess('¡Registro Actualizado!', `Los cambios en <b>${this.datosEdicion.concepto}</b> se guardaron correctamente.`);
      },
      error: (err) => {
        this.procesandoEdicion = false;
        this.swalError('Error al actualizar', err.error?.error || 'No se pudieron guardar los cambios. Intenta de nuevo.');
      }
    });
  }

  // ── Aplicar Beca ──────────────────────────────────────────────
  aplicarBeca(id: number, concepto: string) {
    this.swal({
      title: '¿Aplicar Beca?',
      html: `¿Estás seguro de marcar <b>${concepto}</b> como exento? El alumno no tendrá que pagarlo.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, aplicar beca',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3b82f6'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${environment.apiUrl}/caja/exentar/${id}`, {}).subscribe({
          next: () => {
            this.cargarDatosIndividuales();
            this.swalSuccess('Beca Aplicada', 'El cobro ha sido exentado correctamente.');
          },
          error: (err) => {
            this.swalError('Error', err.error?.error || 'No se pudo aplicar la beca.');
          }
        });
      }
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
    if (pago.pagado || pago.estado === 'EXENTO') {
      this.confirmDialog = {
        visible: true,
        titulo:  '¿Revertir acción?',
        mensaje: `¿Estás seguro de cancelar la acción de "${pago.concepto}"? El recibo volverá a estado de deuda.`,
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
      this.http.delete(`${environment.apiUrl}/caja/pago/${this.confirmDialog.id}`).subscribe({
        next: () => {
          this.confirmDialog.visible = false;
          this.cargarDatosIndividuales();
          this.swalSuccess('¡Cargo Eliminado!', 'El registro fue borrado correctamente del historial.');
        },
        error: (err) => {
          this.confirmDialog.visible = false;
          this.swalError('Error al eliminar', err.error?.error || 'No se pudo eliminar el registro. Intenta de nuevo.');
        }
      });
    } else if (this.confirmDialog.tipo === 'revertir') {
      this.http.put(`${environment.apiUrl}/caja/revertir/${this.confirmDialog.id}`, {}).subscribe({
        next: () => {
          this.confirmDialog.visible = false;
          this.cargarDatosIndividuales();
          this.swalSuccess('Acción Revertida', 'El registro ha vuelto a estado de deuda.');
        },
        error: (err) => {
          this.confirmDialog.visible = false;
          this.swalError('Error al revertir', err.error?.error || 'No se pudo revertir la acción. Intenta de nuevo.');
        }
      });
    }
  }

  // ── Confirmar cobro físico ────────────────────────────────────
  confirmarCobroFisico() {
    if (this.procesandoPago) return;

    if (!this.datosCobro.monto_recibido || !this.datosCobro.fecha || !this.datosCobro.folio) {
      this.swalWarning(
        'Campos incompletos',
        'Para registrar el cobro necesitas ingresar el <b>Monto</b>, la <b>Fecha</b> y el <b>Folio</b> del recibo.'
      );
      return;
    }

    this.procesandoPago = true;

    const payload = { 
      id_pago: Number(this.pagoSeleccionado.id), 
      monto_recibido: parseFloat(this.datosCobro.monto_recibido.toString()),
      fecha: this.datosCobro.fecha,
      folio: String(this.datosCobro.folio).trim()
    };

    this.http.post(`${environment.apiUrl}/caja/registrar`, payload).subscribe({
      next: (res: any) => {
        this.procesandoPago = false;
        this.modalPagarVisible = false;
        this.cargarDatosIndividuales();
        this.swalSuccess(
          '¡Pago Registrado!',
          res.message || 'El cobro se procesó correctamente y quedó vinculado al folio.'
        );
      },
      error: (err) => {
        this.procesandoPago = false;
        this.swalError(
          'Error al registrar',
          err.error?.error || 'Ocurrió un problema al procesar el cobro. Verifica el folio e intenta de nuevo.'
        );
      }
    });
  }

  // ── Helpers de estado ─────────────────────────────────────────
  getEstado(p: any): string {
    if (p.estado && p.estado.toUpperCase() === 'EXENTO') return 'exento'; 
    if (p.pagado)    return 'pagado';
    if (p.es_parcial) return 'parcial';
    if (p.categoria === 'EEE' || p.categoria === 'EXT') return 'deuda';

    const semAlumno = Number(this.alumno?.semestre_actual || this.alumno?.semestre || 1);
    if (Number(p.semestre) < semAlumno) return 'deuda';
    if (p.categoria === 'INSCRIPCION' && Number(p.semestre) === semAlumno) return 'deuda';
    
    if (!p.mes || !p.anio) return 'futuro';

    const hoy = new Date();
    const diferenciaMeses = (p.anio - hoy.getFullYear()) * 12 + (p.mes - (hoy.getMonth() + 1));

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
      parcial: 'Abonado',
      exento:  'Becado'
    };
    return mapa[this.getEstado(p)];
  }

  formatearFolio(folio: string, monto: number, mostrarMonto: boolean): string {
    if (!folio) return '';
    let strFolio = String(folio);

    if (!mostrarMonto) {
      return strFolio.replace(/\(\$.*?\)/g, '').trim();
    } else {
      if (strFolio.includes('(')) {
        return strFolio; 
      }
      return `${strFolio}($${monto})`; 
    }
  }
}