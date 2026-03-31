import { ChangeDetectionStrategy, Component, input, output, HostListener } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

export interface ColumnContextMenuPosition {
  x: number;
  y: number;
}

export interface ColumnContextMenuHeader {
  id: string;
  key: string;
  label: string;
  esIdentificador: boolean;
  esBasico: boolean;
  // Para prefill del modal de edición
  definesProcess: boolean;
  processType: 'INICIO' | 'ETAPA' | 'FIN' | null;
  stageNumber: number | null;
}

@Component({
  selector: 'app-column-context-menu',
  imports: [NgIcon],
  templateUrl: './column-context-menu.component.html',
  styleUrl: './column-context-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColumnContextMenuComponent {
  readonly position = input.required<ColumnContextMenuPosition>();
  readonly header = input.required<ColumnContextMenuHeader>();

  readonly closed = output<void>();
  readonly deleteColumn = output<ColumnContextMenuHeader>();
  readonly editColumn = output<ColumnContextMenuHeader>();
  readonly toggleEsBasico = output<ColumnContextMenuHeader>();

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

  onDelete(): void {
    this.deleteColumn.emit(this.header());
    this.closed.emit();
  }

  onEdit(): void {
    this.editColumn.emit(this.header());
    this.closed.emit();
  }

  onToggleEsBasico(): void {
    // Emitimos el header con esBasico ya invertido — el padre persiste
    this.toggleEsBasico.emit({ ...this.header(), esBasico: !this.header().esBasico });
    // El menú NO se cierra: el usuario puede seguir interactuando
  }

  onMenuClick(event: MouseEvent): void {
    event.stopPropagation();
  }
}
