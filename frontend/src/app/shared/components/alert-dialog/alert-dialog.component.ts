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

  getConfirmButtonClasses(): string {
    switch (this.type()) {
      case 'danger':
        return 'bg-red-600 hover:bg-red-700 focus:ring-red-500';
      case 'warning':
        return 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500';
      case 'info':
        return 'bg-primary-600 hover:bg-primary-700 focus:ring-primary-500';
      case 'default':
      default:
        return 'bg-gray-900 hover:bg-gray-800 focus:ring-gray-500';
    }
  }
}
