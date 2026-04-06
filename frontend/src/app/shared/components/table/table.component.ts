import { Component, input, signal, computed, OnInit, inject, Output, EventEmitter, effect, ElementRef, AfterViewInit, HostListener, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight, lucideFlag, lucideArrowLeftRight } from '@ng-icons/lucide';
import { TableReorderService } from '../../services/table-reorder.service';
import { CellSelectComponent } from '../cell-select/cell-select.component';

export interface ActionColumnConfig {
  /** Header label for the action column */
  headerLabel: string;
  /** Icon name to display (must be registered globally) */
  icon: string;
  /** Tooltip text on hover */
  tooltip?: string;
  /** Width of the column */
  width?: string;
}

export interface TableHeader {
  key: string;
  label: string;
  width?: string; // e.g., '200px', '150px', '100px'
  // Process info for visual indicators
  definesProcess?: boolean;
  processType?: 'INICIO' | 'ETAPA' | 'FIN' | null;
  stageNumber?: number | null;
  // Field metadata (for column operations like delete)
  id?: string;
  esIdentificador?: boolean;
  // Tipo de dato y opciones para campos LIST
  dataType?: string;
  opciones?: string[];
}

export interface TableRow {
  [key: string]: any;
}

@Component({
  selector: 'app-table',
  imports: [CommonModule, ReactiveFormsModule, NgIcon, CellSelectComponent],
  viewProviders: [provideIcons({ lucideChevronLeft, lucideChevronRight, lucideFlag, lucideArrowLeftRight })],
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss'
})
export class TableComponent implements OnInit, AfterViewInit {
  private readonly reorderService = inject(TableReorderService);
  private readonly fb = inject(FormBuilder);
  private readonly elementRef = inject(ElementRef);

  headers = input.required<TableHeader[]>();
  rows = input.required<TableRow[]>();
  itemsPerPage = input<number>(10);
  editable = input<boolean>(false);
  
  /** Computed: edición activa solo si editable=true Y no está guardando */
  canEdit = computed(() => this.editable() && !this.isSaving());

  // Display options
  showFooter = input<boolean>(true);
  showPagination = input<boolean>(true);
  enableSorting = input<boolean>(true);
  enableColumnReorder = input<boolean>(true);
  emptyMessage = input<string>('No hay datos disponibles');

  /** Calcula automáticamente cuántas filas caben en el viewport disponible */
  autoFitRows = input<boolean>(false);

  /** Configuración para columna de acción al final de la tabla */
  actionColumn = input<ActionColumnConfig | null>(null);

  /** Altura de cada fila en px (default: 49px = py-3 + contenido) */
  rowHeight = input<number>(49);

  /** Altura del header en px (default: 41px) */
  headerHeight = input<number>(41);

  /** Altura del footer en px (default: 65px) */
  footerHeight = input<number>(65);

  @Output() dataSaveRequested = new EventEmitter<TableRow[]>();

  /** Emits when user right-clicks on a row */
  readonly rowContextMenu = output<{ row: TableRow; position: { x: number; y: number } }>();

  /** Emits when user clicks on the action column icon */
  readonly actionClicked = output<{ row: TableRow; position: { x: number; y: number } }>();

  /** Emits when user right-clicks on a column header */
  readonly headerContextMenu = output<{ header: TableHeader; position: { x: number; y: number } }>();

  /** Emits when columns are reordered via drag & drop */
  readonly columnsReordered = output<TableHeader[]>();

  currentPage = signal(1);
  draggedFromIndex = signal<number | null>(null);
  dragOverIndex = signal<number | null>(null);
  editingCell = signal<{ rowIndex: number; colKey: string } | null>(null);

  isDirty = signal(false);
  isSaving = signal(false);
  saveStatus = signal<'idle' | 'saving' | 'success' | 'error'>('idle');
  lastError = signal<string | null>(null);

  // Track de celdas modificadas: Map<"rowIndex_colKey", { rowId, colKey, newValue, originalValue }>
  private modifiedCells = new Map<string, { rowId: string; colKey: string; newValue: any; originalValue: any }>();

  // Animación de actualización
  isUpdating = signal(false);

  // Items por página calculados (cuando autoFitRows está activo)
  calculatedItemsPerPage = signal<number>(10);

  formGroup: FormGroup | null = null;

  displayHeaders = computed(() => this.reorderService.headers());
  displayRows = computed(() => this.reorderService.rows());

  /** Items por página efectivos (calculados o del input) */
  effectiveItemsPerPage = computed(() => {
    return this.autoFitRows() ? this.calculatedItemsPerPage() : this.itemsPerPage();
  });

  totalPages = computed(() => {
    return Math.ceil(this.displayRows().length / this.effectiveItemsPerPage());
  });

  paginatedRows = computed(() => {
    const start = (this.currentPage() - 1) * this.effectiveItemsPerPage();
    const end = start + this.effectiveItemsPerPage();
    return this.displayRows().slice(start, end);
  });

  totalItems = computed(() => this.displayRows().length);
  displayedItems = computed(() => {
    const start = (this.currentPage() - 1) * this.effectiveItemsPerPage() + 1;
    const end = Math.min(start + this.effectiveItemsPerPage() - 1, this.totalItems());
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

      // Reinicializar form y tracking cuando cambian los datos
      this.reinitializeForm();

      // Recalcular filas cuando cambian los datos
      if (this.autoFitRows()) {
        setTimeout(() => this.calculateFitRows(), 0);
      }
    });
  }

  ngOnInit(): void {
    // Form se inicializa en el effect cuando llegan los datos
  }

  /**
   * Reinicializa el formulario y el tracking de cambios.
   * Se llama cuando los datos de la tabla cambian.
   */
  private reinitializeForm(): void {
    // Limpiar tracking anterior
    this.modifiedCells.clear();
    this.isDirty.set(false);

    // Reinicializar form
    this.initializeFormGroup();
    this.setupDirtyTracking();
  }

  ngAfterViewInit(): void {
    if (this.autoFitRows()) {
      // Pequeño delay para asegurar que el DOM esté listo
      setTimeout(() => this.calculateFitRows(), 0);
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (this.autoFitRows()) {
      this.calculateFitRows();
    }
  }

  /**
   * Calcula cuántas filas caben en el espacio disponible del viewport.
   * Considera: altura del viewport - posición del elemento - header - footer
   */
  private calculateFitRows(): void {
    const element = this.elementRef.nativeElement as HTMLElement;
    const rect = element.getBoundingClientRect();

    // Espacio disponible desde el top del componente hasta el bottom del viewport
    const viewportHeight = window.innerHeight;
    const availableHeight = viewportHeight - rect.top;

    // Restar header, footer y un pequeño margen de seguridad
    const tableContentHeight = availableHeight - this.headerHeight() - this.footerHeight() - 16;

    // Calcular cuántas filas caben
    const fittingRows = Math.floor(tableContentHeight / this.rowHeight());

    // Mínimo 1 fila, máximo el total de rows
    const finalRows = Math.max(1, Math.min(fittingRows, this.displayRows().length || 1));

    this.calculatedItemsPerPage.set(finalRows);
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

  /**
   * Configura tracking granular de celdas modificadas.
   * Solo las celdas que realmente cambiaron se enviarán al backend.
   */
  private setupDirtyTracking(): void {
    // Suscribirse a cambios de cada control individual
    this.rows().forEach((row, rowIndex) => {
      this.headers().forEach(header => {
        const controlName = `${rowIndex}_${header.key}`;
        const control = this.formGroup?.get(controlName);
        const originalValue = row[header.key];

        control?.valueChanges.subscribe((newValue) => {
          const cellKey = `${rowIndex}_${header.key}`;
          const rowId = row['id'];

          // Comparar con valor original
          if (newValue !== originalValue) {
            // Celda modificada
            this.modifiedCells.set(cellKey, {
              rowId,
              colKey: header.key,
              newValue,
              originalValue,
            });
          } else {
            // Volvió al valor original, remover del tracking
            this.modifiedCells.delete(cellKey);
          }

          // Actualizar isDirty basado en si hay celdas modificadas
          this.isDirty.set(this.modifiedCells.size > 0);
        });
      });
    });
  }

  /**
   * Construye solo las filas que tienen celdas modificadas.
   * Cada fila solo incluye los campos que cambiaron + el id.
   */
  private buildModifiedRows(): TableRow[] {
    // Agrupar celdas modificadas por rowId
    const changesByRow = new Map<string, Record<string, any>>();

    for (const [, cell] of this.modifiedCells) {
      if (!changesByRow.has(cell.rowId)) {
        changesByRow.set(cell.rowId, {});
      }
      changesByRow.get(cell.rowId)![cell.colKey] = cell.newValue;
    }

    // Convertir a array de TableRow (solo con campos modificados + id)
    const modifiedRows: TableRow[] = [];
    for (const [rowId, cambios] of changesByRow) {
      modifiedRows.push({
        id: rowId,
        ...cambios,
      });
    }

    return modifiedRows;
  }

  onManualSave(): void {
    this.isSaving.set(true);
    this.saveStatus.set('saving');
    const modifiedRows = this.buildModifiedRows();
    this.dataSaveRequested.emit(modifiedRows);
  }

  setSaveStatus(status: 'success' | 'error', error?: string): void {
    this.saveStatus.set(status);
    if (status === 'success') {
      this.isDirty.set(false);
      this.isSaving.set(false);
      this.lastError.set(null);
      // Limpiar tracking de celdas modificadas
      this.modifiedCells.clear();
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
      this.columnsReordered.emit(this.reorderService.headers());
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
    if (this.canEdit()) {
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

  /**
   * Convierte el índice relativo de la página actual
   * al índice absoluto dentro del dataset completo.
   */
  getAbsoluteRowIndex(pageRowIndex: number): number {
    return (this.currentPage() - 1) * this.effectiveItemsPerPage() + pageRowIndex;
  }

  getCellControl(rowIndex: number, colKey: string): FormControl {
    const controlName = this.getCellControlName(rowIndex, colKey);
    return this.formGroup!.get(controlName) as FormControl;
  }

  /**
   * Obtiene el valor a mostrar en la celda.
   * Si hay un FormControl (modo editable), usa su valor.
   * Si no, usa el valor original del row.
   */
  getCellValue(rowIndex: number, colKey: string): any {
    if (this.formGroup) {
      const control = this.getCellControl(rowIndex, colKey);
      if (control) {
        return control.value;
      }
    }
    // Fallback al valor original
    return this.displayRows()[rowIndex]?.[colKey];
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

  /**
   * Handles right-click on a table row.
   * Emits the row data and click position for context menu display.
   */
  onRowContextMenu(event: MouseEvent, row: TableRow): void {
    event.preventDefault();
    this.rowContextMenu.emit({
      row,
      position: { x: event.clientX, y: event.clientY },
    });
  }

  /**
   * Handles right-click on a column header.
   * Emits the header data and click position for context menu display.
   */
  onHeaderContextMenu(event: MouseEvent, header: TableHeader): void {
    event.preventDefault();
    this.headerContextMenu.emit({
      header,
      position: { x: event.clientX, y: event.clientY },
    });
  }

  /**
   * Handles click on the action column icon.
   * Emits the row data and click position for menu display.
   */
  onActionClick(event: MouseEvent, row: TableRow): void {
    event.stopPropagation();
    this.actionClicked.emit({
      row,
      position: { x: event.clientX, y: event.clientY },
    });
  }
}
