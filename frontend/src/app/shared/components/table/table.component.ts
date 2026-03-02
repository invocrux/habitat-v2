import { Component, input, signal, computed, OnInit, inject, Output, EventEmitter, DestroyRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { debounceTime } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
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
  imports: [CommonModule, ReactiveFormsModule, NgIcon],
  viewProviders: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss'
})
export class TableComponent implements OnInit {
  private readonly reorderService = inject(TableReorderService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  headers = input.required<TableHeader[]>();
  rows = input.required<TableRow[]>();
  itemsPerPage = input<number>(10);
  editable = input<boolean>(false);

  // Display options
  showFooter = input<boolean>(true);
  showPagination = input<boolean>(true);
  enableSorting = input<boolean>(true);
  enableColumnReorder = input<boolean>(true);
  emptyMessage = input<string>('No hay datos disponibles');

  @Output() dataAutoSaved = new EventEmitter<TableRow[]>();
  @Output() dataSaveRequested = new EventEmitter<TableRow[]>();

  currentPage = signal(1);
  draggedFromIndex = signal<number | null>(null);
  dragOverIndex = signal<number | null>(null);
  editingCell = signal<{ rowIndex: number; colKey: string } | null>(null);

  isDirty = signal(false);
  isSaving = signal(false);
  saveStatus = signal<'idle' | 'saving' | 'success' | 'error'>('idle');
  lastError = signal<string | null>(null);

  // Animación de actualización
  isUpdating = signal(false);

  formGroup: FormGroup | null = null;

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

  constructor() {
    effect(() => {
      const headers = this.headers();
      const rows = this.rows();
      this.isUpdating.set(true);
      setTimeout(() => this.isUpdating.set(false), 300);
      this.reorderService.initialize(headers, rows);
      this.currentPage.set(1);
    });
  }

  ngOnInit(): void {
    this.initializeFormGroup();
    if (this.editable()) {
      this.setupAutoSave();
    }
  }

  private initializeFormGroup(): void {
    const formControls: { [key: string]: any } = {};

    this.rows().forEach((row, rowIndex) => {
      this.headers().forEach(header => {
        const controlName = `${rowIndex}_${header.key}`;
        formControls[controlName] = [row[header.key]];
      });
    });

    this.formGroup = this.fb.group(formControls);
  }

  private setupAutoSave(): void {
    this.formGroup?.valueChanges
      .pipe(
        debounceTime(2000),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.isDirty.set(true);
        this.autoSaveData();
      });
  }

  private autoSaveData(): void {
    this.isSaving.set(true);
    this.saveStatus.set('saving');
    const modifiedRows = this.buildModifiedRows();
    this.dataAutoSaved.emit(modifiedRows);
  }

  private buildModifiedRows(): TableRow[] {
    return this.rows().map((row, rowIndex) => {
      const modifiedRow = { ...row };
      this.headers().forEach(header => {
        const controlName = `${rowIndex}_${header.key}`;
        const control = this.formGroup?.get(controlName);
        if (control) {
          modifiedRow[header.key] = control.value;
        }
      });
      return modifiedRow;
    });
  }

  onManualSave(): void {
    const modifiedRows = this.buildModifiedRows();
    this.dataSaveRequested.emit(modifiedRows);
  }

  setSaveStatus(status: 'success' | 'error', error?: string): void {
    this.saveStatus.set(status);
    if (status === 'success') {
      this.isDirty.set(false);
      this.isSaving.set(false);
      this.lastError.set(null);
      setTimeout(() => this.saveStatus.set('idle'), 3000);
    } else if (status === 'error') {
      this.isSaving.set(false);
      this.lastError.set(error || 'Error al guardar');
    }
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

  onCellDoubleClick(rowIndex: number, colKey: string): void {
    if (this.editable()) {
      this.editingCell.set({ rowIndex, colKey });
    }
  }

  onCellBlur(rowIndex: number, colKey: string): void {
    this.editingCell.set(null);
  }

  onCellKeydown(event: KeyboardEvent, rowIndex: number, colKey: string): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.editingCell.set(null);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      this.editingCell.set(null);
    }
  }

  getCellControlName(rowIndex: number, colKey: string): string {
    return `${rowIndex}_${colKey}`;
  }

  getCellControl(rowIndex: number, colKey: string): FormControl {
    const controlName = this.getCellControlName(rowIndex, colKey);
    return this.formGroup!.get(controlName) as FormControl;
  }

  isEditingCell(rowIndex: number, colKey: string): boolean {
    const editing = this.editingCell();
    return editing?.rowIndex === rowIndex && editing?.colKey === colKey;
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
