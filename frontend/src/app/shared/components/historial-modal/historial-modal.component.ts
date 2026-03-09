import { ChangeDetectionStrategy, Component, input, output, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { ModalHeaderComponent } from '../modal-header/modal-header.component';
import { ModalFooterComponent } from '../modal-footer/modal-footer.component';
import { backdropAnimation, modalContentAnimation } from '../../animations';

export enum TipoEventoHistorial {
  CREACION = 'CREACION',
  EDICION = 'EDICION',
  CAMBIO_FASE = 'CAMBIO_FASE',
  ELIMINACION = 'ELIMINACION',
}

export interface HistorialItem {
  id: string;
  beneficiarioId: string;
  tipoEvento: TipoEventoHistorial;
  descripcion: string;
  datosAnteriores: Record<string, unknown> | null;
  datosNuevos: Record<string, unknown> | null;
  usuarioId: string;
  usuarioNombre?: string;
  usuarioRol?: string;
  fechaEvento: string;
  metadata?: Record<string, unknown> | null;
}

@Component({
  selector: 'app-historial-modal',
  imports: [CommonModule, NgIcon, ModalHeaderComponent, ModalFooterComponent],
  templateUrl: './historial-modal.component.html',
  styleUrl: './historial-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [backdropAnimation, modalContentAnimation],
})
export class HistorialModalComponent {
  /** Controla si el modal está visible */
  readonly isOpen = input.required<boolean>();

  /** Items del historial a mostrar */
  readonly historial = input<HistorialItem[]>([]);

  /** Indica si está cargando datos */
  readonly isLoading = input<boolean>(false);

  /** Identificador del beneficiario (para mostrar en el header si se quiere) */
  readonly beneficiarioId = input<string>('');

  /** Emite cuando se cierra el modal */
  readonly closed = output<void>();

  /** Verifica si hay historial */
  readonly hasHistorial = computed(() => this.historial().length > 0);

  onClose(): void {
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.onClose();
    }
  }

  constructor() {
    effect(() => {
        console.log('historial', this.historial());

    })
  }

  /**
   * Formatea la fecha relativa (Hoy, Ayer, o fecha completa)
   */
  formatFecha(fechaStr: string): string {
    const fecha = new Date(fechaStr);
    const hoy = new Date();
    const ayer = new Date(hoy);
    ayer.setDate(ayer.getDate() - 1);

    const esHoy = fecha.toDateString() === hoy.toDateString();
    const esAyer = fecha.toDateString() === ayer.toDateString();

    const hora = fecha.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    if (esHoy) {
      return `Hoy, ${hora}`;
    } else if (esAyer) {
      return `Ayer, ${hora}`;
    } else {
      return fecha.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }) + `, ${hora}`;
    }
  }

  /**
   * Obtiene las iniciales del nombre del usuario
   */
  getIniciales(nombre?: string): string {
    if (!nombre) return '?';
    const partes = nombre.split(' ');
    if (partes.length >= 2) {
      return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    return nombre.substring(0, 2).toUpperCase();
  }

  /**
   * Determina si es el primer item (para estilo activo)
   */
  isFirstItem(index: number): boolean {
    return index === 0;
  }

  /**
   * Determina si es el último item (para ocultar la línea)
   */
  isLastItem(index: number): boolean {
    return index === this.historial().length - 1;
  }

  /**
   * Obtiene el ícono según el tipo de evento
   */
  getEventIcon(tipo: TipoEventoHistorial): string {
    switch (tipo) {
      case TipoEventoHistorial.CREACION:
        return 'lucidePlus';
      case TipoEventoHistorial.EDICION:
        return 'lucidePencil';
      case TipoEventoHistorial.CAMBIO_FASE:
        return 'lucideArrowRight';
      case TipoEventoHistorial.ELIMINACION:
        return 'lucideTrash2';
      default:
        return 'lucideHistory';
    }
  }

  /**
   * Obtiene el campo que cambió (para ediciones)
   */
  getCampoEditado(item: HistorialItem): string | null {
    if (item.tipoEvento !== TipoEventoHistorial.EDICION) return null;
    if (!item.datosAnteriores && !item.datosNuevos) return null;

    const keys = Object.keys(item.datosNuevos || item.datosAnteriores || {});
    return keys[0] || null;
  }

  /**
   * Obtiene el valor anterior formateado
   */
  getValorAnterior(item: HistorialItem): string {
    if (!item.datosAnteriores) return '-';

    if (item.tipoEvento === TipoEventoHistorial.CAMBIO_FASE) {
      return String(item.datosAnteriores['fase'] || '-');
    }

    const campo = this.getCampoEditado(item);
    if (campo && item.datosAnteriores[campo] !== undefined) {
      return String(item.datosAnteriores[campo]);
    }

    return '-';
  }

  /**
   * Obtiene el valor nuevo formateado
   */
  getValorNuevo(item: HistorialItem): string {
    if (!item.datosNuevos) return '-';

    if (item.tipoEvento === TipoEventoHistorial.CAMBIO_FASE) {
      return String(item.datosNuevos['fase'] || '-');
    }

    const campo = this.getCampoEditado(item);
    if (campo && item.datosNuevos[campo] !== undefined) {
      return String(item.datosNuevos[campo]);
    }

    return '-';
  }

  /**
   * Determina si mostrar la tarjeta de cambios
   */
  showChangesCard(item: HistorialItem): boolean {
    return item.tipoEvento === TipoEventoHistorial.EDICION ||
           item.tipoEvento === TipoEventoHistorial.CAMBIO_FASE;
  }
}
