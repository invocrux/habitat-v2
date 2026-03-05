import {
  Component,
  input,
  output,
  effect,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';

export type AlertDialogType = 'danger' | 'warning' | 'info' | 'default';

@Component({
  selector: 'app-alert-dialog',
  standalone: true,
  imports: [],
  templateUrl: './alert-dialog.component.html',
  styleUrl: './alert-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertDialogComponent {
  /** Controla la visibilidad del dialog */
  open = input<boolean>(false);

  /** Tipo de alerta: danger (rojo), warning (amarillo), info (primary/naranja), default (gris oscuro) */
  type = input<AlertDialogType>('default');

  /** Título del dialog */
  title = input<string>('¿Estás seguro?');

  /** Descripción/mensaje del dialog */
  description = input<string>('Esta acción no se puede deshacer.');

  /** Texto del botón cancelar */
  cancelText = input<string>('Cancelar');

  /** Texto del botón confirmar */
  confirmText = input<string>('Confirmar');

  /** Mostrar estado de carga en el botón confirmar */
  loading = input<boolean>(false);

  /** Evento cuando se cancela (cierra sin confirmar) */
  cancelled = output<void>();

  /** Evento cuando se confirma */
  confirmed = output<void>();

  /** Controla la animación de entrada/salida */
  isVisible = signal(false);
  isAnimating = signal(false);

  constructor() {
    effect(() => {
      if (this.open()) {
        this.isVisible.set(true);
        // Pequeño delay para que la animación de entrada funcione
        setTimeout(() => this.isAnimating.set(true), 10);
      } else {
        this.isAnimating.set(false);
        // Esperar a que termine la animación antes de ocultar
        setTimeout(() => this.isVisible.set(false), 200);
      }
    });
  }

  onCancel(): void {
    if (this.loading()) return;
    this.cancelled.emit();
  }

  onConfirm(): void {
    if (this.loading()) return;
    this.confirmed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    // Solo cerrar si se hace click en el backdrop, no en el contenido
    if (event.target === event.currentTarget) {
      this.onCancel();
    }
  }

  /** Clases para la barra de acento inferior según el tipo */
  getAccentStripClasses(): string {
    switch (this.type()) {
      case 'danger':
        return 'bg-gradient-to-r from-red-500/40 via-red-500 to-red-500/40';
      case 'warning':
        return 'bg-gradient-to-r from-amber-500/40 via-amber-500 to-amber-500/40';
      case 'info':
        return 'bg-gradient-to-r from-primary-500/40 via-primary-500 to-primary-500/40';
      case 'default':
      default:
        return 'bg-gradient-to-r from-slate-400/40 via-slate-400 to-slate-400/40';
    }
  }

  /** Clases para el botón de confirmar según el tipo */
  getConfirmButtonClasses(): string {
    switch (this.type()) {
      case 'danger':
        return 'bg-red-500 hover:bg-red-600';
      case 'warning':
        return 'bg-amber-500 hover:bg-amber-600';
      case 'info':
        return 'bg-primary-500 hover:bg-primary-600';
      case 'default':
      default:
        return 'bg-slate-900 hover:bg-slate-800';
    }
  }
}
