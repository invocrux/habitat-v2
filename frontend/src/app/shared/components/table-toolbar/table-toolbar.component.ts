import {
  Component,
  input,
  output,
  computed,
  signal,
  effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideSearch,
  lucideX,
  lucideFilter,
  lucideFilterX,
  lucideEllipsisVertical,
  lucideRefreshCw,
  lucidePlus,
  lucideUpload,
  lucideSettings2,
} from '@ng-icons/lucide';
import { TableHeader, TableRow } from '../table/table.component';
import {
  FilterModalComponent,
  AppliedFilters,
} from '../filter-modal/filter-modal.component';
import {
  ToolbarActionsMenuComponent,
  ToolbarAction,
} from './toolbar-actions-menu/toolbar-actions-menu.component';

@Component({
  selector: 'app-table-toolbar',
  imports: [
    CommonModule,
    FormsModule,
    NgIcon,
    FilterModalComponent,
    ToolbarActionsMenuComponent,
  ],
  viewProviders: [
    provideIcons({
      lucideSearch,
      lucideX,
      lucideFilter,
      lucideFilterX,
      lucideEllipsisVertical,
      lucideRefreshCw,
      lucidePlus,
      lucideUpload,
      lucideSettings2,
    }),
  ],
  templateUrl: './table-toolbar.component.html',
  styleUrl: './table-toolbar.component.scss',
})
export class TableToolbarComponent {
  // Inputs
  headers = input.required<TableHeader[]>();
  rows = input.required<TableRow[]>();
  hasPendingChanges = input<boolean>(false);

  // Outputs
  filteredData = output<TableRow[]>();
  exportRequested = output<'csv' | 'excel'>();
  importRequested = output<void>();
  addFieldRequested = output<void>();
  bulkEditRequested = output<void>();
  refreshRequested = output<void>();
  configRequested = output<void>();

  // State
  searchTerm = signal('');
  isFilterModalOpen = signal(false);
  isActionsMenuOpen = signal(false);
  appliedFilters = signal<AppliedFilters>({});

  // Cuenta total de filtros activos
  activeFiltersCount = computed(() => {
    const filters = this.appliedFilters();
    return Object.values(filters).reduce((sum, set) => sum + set.size, 0);
  });

  // Computed que calcula los datos filtrados reactivamente (búsqueda + filtros)
  readonly filteredResult = computed(() => {
    const rowsData = this.rows();
    const search = this.searchTerm().trim();
    const filters = this.appliedFilters();
    let result = [...rowsData];

    // 1. Aplicar búsqueda (global o múltiple)
    if (search) {
      result = this.applySearch(result, search);
    }

    // 2. Aplicar filtros de columna (del modal)
    Object.entries(filters).forEach(([key, selectedValues]) => {
      if (selectedValues.size > 0) {
        result = result.filter((row) => {
          const value = String(row[key] ?? '');
          return selectedValues.has(value);
        });
      }
    });

    return result;
  });

  constructor() {
    // Efecto para emitir datos filtrados cuando cambie el computed
    effect(() => {
      const filtered = this.filteredResult();
      setTimeout(() => this.filteredData.emit(filtered), 0);
    });
  }

  // Normaliza espacios: múltiples espacios → uno solo
  private normalizeSpaces(str: string): string {
    return str.replace(/\s+/g, ' ').trim();
  }

  // Detecta si es búsqueda múltiple (tiene comas) o global
  private applySearch(rows: TableRow[], search: string): TableRow[] {
    const hasCommas = search.includes(',');

    if (hasCommas) {
      // Búsqueda múltiple: separar por comas y buscar coincidencias exactas
      const searchValues = search
        .split(',')
        .map((v) => this.normalizeSpaces(v.toLowerCase()))
        .filter((v) => v.length > 0);

      return rows.filter((row) => {
        return Object.values(row).some((cellValue) => {
          const cellStr = this.normalizeSpaces(
            String(cellValue ?? '').toLowerCase(),
          );
          return searchValues.some(
            (sv) => cellStr === sv || cellStr.includes(sv),
          );
        });
      });
    } else {
      // Búsqueda global: buscar en todas las columnas
      const searchLower = this.normalizeSpaces(search.toLowerCase());
      return rows.filter((row) => {
        return Object.values(row).some((cellValue) => {
          const cellStr = this.normalizeSpaces(
            String(cellValue ?? '').toLowerCase(),
          );
          return cellStr.includes(searchLower);
        });
      });
    }
  }

  // Maneja cambio en el input de búsqueda
  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  // Abre el modal de filtros
  openFilterModal(): void {
    this.isFilterModalOpen.set(true);
  }

  // Cierra el modal de filtros
  closeFilterModal(): void {
    this.isFilterModalOpen.set(false);
  }

  // Aplica los filtros desde el modal
  onFiltersApplied(filters: AppliedFilters): void {
    this.appliedFilters.set(filters);
  }

  // Limpia TODO (búsqueda + filtros)
  clearAll(): void {
    this.searchTerm.set('');
    this.appliedFilters.set({});
  }

  // Verifica si hay algún filtro activo
  hasActiveFilters(): boolean {
    const hasSearch = this.searchTerm().trim().length > 0;
    return hasSearch || this.activeFiltersCount() > 0;
  }

  // Emite evento para refrescar datos
  onRefresh(): void {
    this.refreshRequested.emit();
  }

  // Actions menu
  toggleActionsMenu(): void {
    this.isActionsMenuOpen.update((v) => !v);
  }

  closeActionsMenu(): void {
    this.isActionsMenuOpen.set(false);
  }

  // Handle actions from menu
  onMenuAction(action: ToolbarAction): void {
    switch (action) {
      case 'addField':
        this.addFieldRequested.emit();
        break;
      case 'bulkEdit':
        this.bulkEditRequested.emit();
        break;
      case 'exportCsv':
        this.exportRequested.emit('csv');
        break;
      case 'exportExcel':
        this.exportRequested.emit('excel');
        break;
      case 'import':
        this.importRequested.emit();
        break;
    }
  }
}
