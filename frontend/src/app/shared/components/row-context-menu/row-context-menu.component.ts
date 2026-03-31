import { ChangeDetectionStrategy, Component, input, output, HostListener } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

export type RowContextAction = 'viewHistory' | 'changePhase' | 'deleteRow';

export interface ContextMenuPosition {
  x: number;
  y: number;
}

@Component({
  selector: 'app-row-context-menu',
  imports: [NgIcon],
  templateUrl: './row-context-menu.component.html',
  styleUrl: './row-context-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RowContextMenuComponent {
  /** Posición del menú en pantalla */
  readonly position = input.required<ContextMenuPosition>();
  
  /** ID del beneficiario seleccionado */
  readonly beneficiarioId = input.required<string>();

  /** Emite cuando se cierra el menú */
  readonly closed = output<void>();
  
  /** Emite la acción seleccionada con el ID del beneficiario */
  readonly action = output<{ action: RowContextAction; beneficiarioId: string }>();

  /** Emite cuando se solicita eliminar la fila */
  readonly deleteRow = output<string>();

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closed.emit();
  }

  @HostListener('document:contextmenu')
  onDocumentContextMenu(): void {
    this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closed.emit();
  }

  onAction(actionType: RowContextAction): void {
    this.action.emit({ 
      action: actionType, 
      beneficiarioId: this.beneficiarioId() 
    });
    this.closed.emit();
  }

  onDeleteRow(): void {
    this.deleteRow.emit(this.beneficiarioId());
    this.closed.emit();
  }

  /** Previene que el click en el menú lo cierre */
  onMenuClick(event: MouseEvent): void {
    event.stopPropagation();
  }
}
