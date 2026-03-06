import { ChangeDetectionStrategy, Component, input, output, computed, HostListener } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { FaseType, FASE_CONFIG } from '@features/fases/utils/fase.config';

export interface FaseMenuPosition {
  x: number;
  y: number;
}

export interface FaseChangeEvent {
  beneficiarioId: string;
  faseDestino: FaseType;
}

interface FaseOption {
  value: FaseType;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-fase-menu',
  imports: [NgIcon],
  templateUrl: './fase-menu.component.html',
  styleUrl: './fase-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaseMenuComponent {
  /** Posicion del menu en pantalla */
  readonly position = input.required<FaseMenuPosition>();
  
  /** ID del beneficiario seleccionado */
  readonly beneficiarioId = input.required<string>();
  
  /** Fase actual del beneficiario (se excluye del menu) */
  readonly faseActual = input.required<FaseType>();

  /** Emite cuando se cierra el menu */
  readonly closed = output<void>();
  
  /** Emite cuando se selecciona una fase destino */
  readonly faseSelected = output<FaseChangeEvent>();

  /** Opciones de fase disponibles (excluyendo la actual) */
  readonly fasesDisponibles = computed<FaseOption[]>(() => {
    const actual = this.faseActual();
    const todasLasFases: FaseType[] = ['FORMULACION', 'EJECUCION', 'FACTURACION', 'RECHAZADO'];
    
    return todasLasFases
      .filter(fase => fase !== actual)
      .map(fase => ({
        value: fase,
        label: FASE_CONFIG[fase].title,
        icon: FASE_CONFIG[fase].icon,
      }));
  });

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closed.emit();
  }

  onFaseClick(fase: FaseType): void {
    this.faseSelected.emit({
      beneficiarioId: this.beneficiarioId(),
      faseDestino: fase,
    });
    this.closed.emit();
  }

  /** Previene que el click en el menu lo cierre */
  onMenuClick(event: MouseEvent): void {
    event.stopPropagation();
  }
}
