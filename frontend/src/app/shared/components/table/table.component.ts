import { Component, input, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableReorderService } from '../../services/table-reorder.service';

export interface TableHeader {
  key: string;
  label: string;
  width?: string; // e.g., '200px', '150px', '100px'
}

export interface TableRow {
  [key: string]: any;
}

@Component({
  selector: 'app-table',
  imports: [CommonModule],
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss'
})
export class TableComponent implements OnInit {
  private readonly reorderService = inject(TableReorderService);

  headers = input.required<TableHeader[]>();
  rows = input.required<TableRow[]>();
  itemsPerPage = input<number>(10);

  currentPage = signal(1);
  draggedFromIndex = signal<number | null>(null);
  dragOverIndex = signal<number | null>(null);

  displayHeaders = computed(() => this.reorderService.headers());
  displayRows = computed(() => this.reorderService.rows());

  totalPages = computed(() => {
    return Math.ceil(this.displayRows().length / this.itemsPerPage());
  });

  paginatedRows = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    const end = start + this.itemsPerPage();
    return this.displayRows().slice(start, end);
  });

  totalItems = computed(() => this.displayRows().length);
  displayedItems = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage() + 1;
    const end = Math.min(start + this.itemsPerPage() - 1, this.totalItems());
    return { start, end };
  });

  ngOnInit(): void {
    this.reorderService.initialize(this.headers(), this.rows());
  }

  onHeaderDragStart(index: number): void {
    this.draggedFromIndex.set(index);
  }

  onHeaderDragOver(index: number, event: DragEvent): void {
    event.preventDefault();
    this.dragOverIndex.set(index);
  }

  onHeaderDragLeave(): void {
    this.dragOverIndex.set(null);
  }

  onHeaderDrop(toIndex: number): void {
    const fromIndex = this.draggedFromIndex();
    if (fromIndex !== null && fromIndex !== toIndex) {
      this.reorderService.reorderHeaders(fromIndex, toIndex);
    }
    this.draggedFromIndex.set(null);
    this.dragOverIndex.set(null);
  }

  onHeaderClick(headerKey: string): void {
    this.reorderService.sortByColumn(headerKey);
    this.currentPage.set(1); // Reset a la primera página al cambiar el sort
  }

  getSortIndicator(headerKey: string): string {
    const sortState = this.reorderService.getSortState();
    if (sortState.column !== headerKey) return '';
    return sortState.direction === 'asc' ? ' ▲' : ' ▼';
  }

  getColumnWidth(header: TableHeader): string {
    return header.width || '150px';
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
    }
  }

  previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
    }
  }
}
