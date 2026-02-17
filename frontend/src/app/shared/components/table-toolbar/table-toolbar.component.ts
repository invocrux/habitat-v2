import { Component, input, output, computed, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { 
  lucideSearch, 
  lucideX, 
  lucideFilter, 
  lucideFilterX, 
  lucideDownload, 
  lucideChevronUp, 
  lucideChevronDown,
  lucideFileText,
  lucideFileSpreadsheet,
  lucideUpload
} from '@ng-icons/lucide';
import { TableHeader, TableRow } from '../table/table.component';
import { FilterModalComponent, AppliedFilters } from '../filter-modal/filter-modal.component';

@Component({
  selector: 'app-table-toolbar',
  imports: [CommonModule, FormsModule, NgIcon, FilterModalComponent],
  viewProviders: [provideIcons({ 
    lucideSearch, 
    lucideX, 
    lucideFilter, 
    lucideFilterX, 
    lucideDownload, 
    lucideChevronUp, 
    lucideChevronDown,
    lucideFileText,
    lucideFileSpreadsheet,
    lucideUpload
  })],
  templateUrl: './table-toolbar.component.html',
  styleUrl: './table-toolbar.component.scss'
})
export class TableToolbarComponent {
  // Inputs
  headers = input.required<TableHeader[]>();
  rows = input.required<TableRow[]>();

  // Outputs
  filteredData = output<TableRow[]>();
  exportRequested = output<'csv' | 'excel'>();
  importRequested = output<void>();

  // State
  searchTerm = signal('');
  isFilterModalOpen = signal(false);
  isExportDropdownOpen = signal(false);
  appliedFilters = signal<AppliedFilters>({});

  // Cuenta total de filtros activos
  activeFiltersCount = computed(() => {
    const filters = this.appliedFilters();
    return Object.values(filters).reduce((sum, set) => sum + set.size, 0);
  });

  constructor() {
    // Efecto para emitir datos filtrados cuando cambie algo
    effect(() => {
      const filtered = this.applyAllFilters();
      this.filteredData.emit(filtered);
    });
  }

  // Aplica todos los filtros activos
  private applyAllFilters(): TableRow[] {
    let result = [...this.rows()];
    const search = this.searchTerm().trim();
    const filters = this.appliedFilters();

    // 1. Aplicar búsqueda (global o múltiple)
    if (search) {
      result = this.applySearch(result, search);
    }

    // 2. Aplicar filtros de columna (del modal)
    Object.entries(filters).forEach(([key, selectedValues]) => {
      if (selectedValues.size > 0) {
        result = result.filter(row => {
          const value = String(row[key] ?? '');
          return selectedValues.has(value);
        });
      }
    });

    return result;
  }

  // Detecta si es búsqueda múltiple (tiene comas) o global
  private applySearch(rows: TableRow[], search: string): TableRow[] {
    const hasCommas = search.includes(',');

    if (hasCommas) {
      // Búsqueda múltiple: separar por comas y buscar coincidencias exactas
      const searchValues = search
        .split(',')
        .map(v => v.trim().toLowerCase())
        .filter(v => v.length > 0);

      return rows.filter(row => {
        return Object.values(row).some(cellValue => {
          const cellStr = String(cellValue ?? '').toLowerCase();
          return searchValues.some(sv => cellStr === sv || cellStr.includes(sv));
        });
      });
    } else {
      // Búsqueda global: buscar en todas las columnas
      const searchLower = search.toLowerCase();
      return rows.filter(row => {
        return Object.values(row).some(cellValue => {
          const cellStr = String(cellValue ?? '').toLowerCase();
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

  // Export dropdown
  toggleExportDropdown(): void {
    this.isExportDropdownOpen.update(v => !v);
  }

  closeExportDropdown(): void {
    this.isExportDropdownOpen.set(false);
  }

  // Export handlers
  onExportCSV(): void {
    this.exportRequested.emit('csv');
    this.closeExportDropdown();
  }

  onExportExcel(): void {
    this.exportRequested.emit('excel');
    this.closeExportDropdown();
  }

  onImport(): void {
    this.importRequested.emit();
  }
}
