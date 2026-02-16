import { Injectable, signal, computed } from '@angular/core';
import { TableHeader, TableRow } from '../components/table/table.component';

@Injectable({
  providedIn: 'root'
})
export class TableReorderService {
  private originalHeaders = signal<TableHeader[]>([]);
  private reorderedHeaders = signal<TableHeader[]>([]);
  private originalRows = signal<TableRow[]>([]);
  private sortColumn = signal<string | null>(null);
  private sortDirection = signal<'asc' | 'desc'>('asc');

  headers = computed(() => this.reorderedHeaders());
  rows = computed(() => this.getSortedRows());

  /**
   * Inicializa el servicio con headers y rows
   */
  initialize(headers: TableHeader[], rows: TableRow[]): void {
    this.originalHeaders.set([...headers]);
    this.reorderedHeaders.set([...headers]);
    this.originalRows.set([...rows]);
  }

  /**
   * Reordena los headers basado en el índice del elemento arrastrado
   */
  reorderHeaders(fromIndex: number, toIndex: number): void {
    const headers = [...this.reorderedHeaders()];
    const [movedHeader] = headers.splice(fromIndex, 1);
    headers.splice(toIndex, 0, movedHeader);
    this.reorderedHeaders.set(headers);
  }

  /**
   * Ordena las filas por una columna específica
   */
  sortByColumn(columnKey: string): void {
    if (this.sortColumn() === columnKey) {
      // Toggle direction si hace click en la misma columna
      this.sortDirection.update(dir => dir === 'asc' ? 'desc' : 'asc');
    } else {
      // Nueva columna, comenzar con ascendente
      this.sortColumn.set(columnKey);
      this.sortDirection.set('asc');
    }
  }

  /**
   * Obtiene las filas ordenadas según la columna y dirección
   */
  private getSortedRows(): TableRow[] {
    const rows = [...this.originalRows()];
    
    if (!this.sortColumn()) {
      return rows;
    }

    const columnKey = this.sortColumn()!;
    const direction = this.sortDirection();

    rows.sort((a, b) => {
      const aVal = a[columnKey];
      const bVal = b[columnKey];

      if (aVal === undefined || bVal === undefined) {
        return 0;
      }

      let comparison = 0;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        comparison = aVal.localeCompare(bVal);
      } else if (typeof aVal === 'number' && typeof bVal === 'number') {
        comparison = aVal - bVal;
      }

      return direction === 'asc' ? comparison : -comparison;
    });

    return rows;
  }

  /**
   * Resetea el orden y sort
   */
  reset(): void {
    this.reorderedHeaders.set([...this.originalHeaders()]);
    this.sortColumn.set(null);
    this.sortDirection.set('asc');
  }

  /**
   * Obtiene la columna actual ordenada y su dirección
   */
  getSortState(): { column: string | null; direction: 'asc' | 'desc' } {
    return {
      column: this.sortColumn(),
      direction: this.sortDirection()
    };
  }
}
