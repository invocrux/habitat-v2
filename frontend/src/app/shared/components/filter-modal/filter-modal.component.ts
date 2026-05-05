import { Component, input, output, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFilter, lucideX, lucideFilterX } from '@ng-icons/lucide';
import { TableHeader, TableRow } from '../table/table.component';
import { LoadingStateComponent } from '../loading-state/loading-state.component';

export type ExternalFilterOptions = ColumnFilter[];

export interface FilterOption {
  value: string;
  count: number;
  selected: boolean;
  /**
   * Raw DB variants that were collapsed into this option during normalization.
   * Present only in server-filter mode. Used by table-toolbar to expand the
   * selected normalized value back to all raw variants before sending to backend.
   */
  rawVariants?: string[];
}

export interface ColumnFilter {
  key: string;
  label: string;
  options: FilterOption[];
}

export interface AppliedFilters {
  [key: string]: Set<string>;
}

@Component({
  selector: 'app-filter-modal',
  imports: [CommonModule, NgIcon, LoadingStateComponent],
  viewProviders: [provideIcons({ lucideFilter, lucideX, lucideFilterX })],
  templateUrl: './filter-modal.component.html',
  styleUrl: './filter-modal.component.scss'
})
export class FilterModalComponent {
  private readonly FILTER_THRESHOLD = 15;
  private readonly ANIMATION_DURATION = 200; // ms

  // Inputs
  isOpen = input.required<boolean>();
  headers = input.required<TableHeader[]>();
  rows = input.required<TableRow[]>();
  currentFilters = input<AppliedFilters>({});
  /**
   * When provided (server-filter mode), these options replace the locally-derived
   * filter options. Each ColumnFilter contains values fetched from the backend so
   * they reflect the full dataset, not only the current page.
   */
  externalFilterOptions = input<ExternalFilterOptions | null>(null);
  externalOptionsLoading = input<boolean>(false);
  /**
   * Total number of records in the dataset (server-side context).
   * When provided alongside externalFilterOptions, the footer uses this count
   * instead of rows().length so it reflects the full phase, not just the page.
   */
  totalItems = input<number | null>(null);

  // Outputs
  closed = output<void>();
  filtersApplied = output<AppliedFilters>();

  // Estado temporal de filtros (antes de aplicar)
  tempFilters = signal<AppliedFilters>({});

  // Columnas cuyos chips están activos (el usuario las seleccionó para filtrar)
  selectedColumns = signal<Set<string>>(new Set());

  // Estado de animación
  isVisible = signal(false);
  isAnimating = signal(false);

  /** True mientras los filtros disponibles se están recalculando localmente */
  isLoading = signal(false);

  /** Loading final que incluye fetch async del padre + estabilización local */
  readonly showLoading = computed(() => this.externalOptionsLoading() || this.isLoading());

  private _loadingTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Efecto para manejar apertura/cierre con animación
    effect(() => {
      const open = this.isOpen();
      
      if (open) {
        // Abrir: mostrar y animar entrada
        this.isVisible.set(true);
        this.onModalOpen();
        // Pequeño delay para que el DOM se renderice antes de animar
        requestAnimationFrame(() => {
          this.isAnimating.set(true);
        });
      } else if (this.isVisible()) {
        // Cerrar: animar salida y luego ocultar
        this.isAnimating.set(false);
        setTimeout(() => {
          this.isVisible.set(false);
        }, this.ANIMATION_DURATION);
      }
    });

    // Efecto de loading: se activa cuando cambian los inputs que recalculan availableFilters.
    // Lee las dependencias reactivas (headers, rows, externalFilterOptions) para que Angular
    // registre el tracking. Luego pone isLoading en true y lo apaga en el siguiente tick
    // para que los computed() ya hayan estabilizado antes de mostrar el contenido.
    effect(() => {
        // Track reactive dependencies
        this.headers();
        this.rows();
        this.externalFilterOptions();
        this.externalOptionsLoading();

      // Solo mostrar loading si el modal está abierto
      if (!this.isOpen()) return;

        this.isLoading.set(true);
        if (this._loadingTimer !== null) clearTimeout(this._loadingTimer);
        this._loadingTimer = setTimeout(() => {
          this.isLoading.set(false);
          this._loadingTimer = null;
        }, 0);
    });
  }

  // Genera los filtros dinámicos con conteo
  availableFilters = computed<ColumnFilter[]>(() => {
    const external = this.externalFilterOptions();

    // Server-filter mode: use backend-provided options with currently applied selections
    if (external !== null) {
      const current = this.tempFilters();
      return external.map(f => {
        const selectedSet = current[f.key] || new Set<string>();
        return {
          ...f,
          options: f.options.map(o => ({ ...o, selected: selectedSet.has(o.value) })),
        };
      });
    }

    const filters: ColumnFilter[] = [];
    const headers = this.headers();
    const rows = this.rows();
    const current = this.tempFilters();

    headers.forEach(header => {
      const valueCounts = new Map<string, number>();

      rows.forEach(row => {
        const value = row[header.key];
        if (value !== null && value !== undefined && value !== '') {
          const strValue = String(value);
          valueCounts.set(strValue, (valueCounts.get(strValue) || 0) + 1);
        }
      });

      // Solo crear filtro si hay valores únicos <= threshold y > 1
      if (valueCounts.size > 1 && valueCounts.size <= this.FILTER_THRESHOLD) {
        const selectedSet = current[header.key] || new Set<string>();
        
        const options: FilterOption[] = Array.from(valueCounts.entries())
          .map(([value, count]) => ({
            value,
            count,
            selected: selectedSet.has(value)
          }))
          .sort((a, b) => a.value.localeCompare(b.value));

        filters.push({
          key: header.key,
          label: header.label,
          options
        });
      }
    });

    return filters;
  });

  // Solo los filtros de columnas que el usuario seleccionó (chips activos)
  activeFilters = computed<ColumnFilter[]>(() => {
    const selected = this.selectedColumns();
    return this.availableFilters().filter(f => selected.has(f.key));
  });

  // Cuenta total de filtros seleccionados
  totalSelectedFilters = computed(() => {
    const filters = this.tempFilters();
    return Object.values(filters).reduce((sum, set) => sum + set.size, 0);
  });

  // Cuenta registros que coinciden con filtros actuales
  filteredCount = computed(() => {
    // In server-filter mode, we can't re-count locally because we only have a page.
    // Just return null — template will handle display differently.
    if (this.externalFilterOptions() !== null) return null;

    const filters = this.tempFilters();
    const rows = this.rows();
    
    // Si no hay filtros, mostrar todos
    const hasFilters = Object.values(filters).some(set => set.size > 0);
    if (!hasFilters) return rows.length;

    return rows.filter(row => {
      return Object.entries(filters).every(([key, selectedValues]) => {
        if (selectedValues.size === 0) return true;
        const value = String(row[key] ?? '');
        return selectedValues.has(value);
      });
    }).length;
  });

  // Inicializa filtros temporales cuando se abre el modal
  onModalOpen(): void {
    // Clonar filtros actuales
    const current = this.currentFilters();
    const cloned: AppliedFilters = {};
    
    Object.entries(current).forEach(([key, set]) => {
      cloned[key] = new Set(set);
    });
    
    this.tempFilters.set(cloned);

    // Pre-seleccionar chips de columnas que ya tienen filtros activos
    const preSelected = new Set<string>(
      Object.entries(current)
        .filter(([, set]) => set.size > 0)
        .map(([key]) => key)
    );
    this.selectedColumns.set(preSelected);
  }

  // Activa/desactiva un chip de columna
  toggleColumn(key: string): void {
    this.selectedColumns.update(current => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
        // Limpiar los valores de filtro de esa columna al deseleccionar
        this.tempFilters.update(filters => {
          const updated = { ...filters };
          delete updated[key];
          return updated;
        });
      } else {
        next.add(key);
      }
      return next;
    });
  }

  // Toggle un valor de filtro
  toggleFilterValue(filterKey: string, value: string): void {
    this.tempFilters.update(filters => {
      const newFilters = { ...filters };
      
      if (!newFilters[filterKey]) {
        newFilters[filterKey] = new Set<string>();
      } else {
        newFilters[filterKey] = new Set(newFilters[filterKey]);
      }

      if (newFilters[filterKey].has(value)) {
        newFilters[filterKey].delete(value);
      } else {
        newFilters[filterKey].add(value);
      }

      return newFilters;
    });
  }

  // Verifica si un valor está seleccionado
  isSelected(filterKey: string, value: string): boolean {
    return this.tempFilters()[filterKey]?.has(value) ?? false;
  }

  selectedCount(filterKey: string): number {
    return this.tempFilters()[filterKey]?.size ?? 0;
  }

  // Limpiar todos los filtros y deseleccionar todos los chips
  clearAllFilters(): void {
    this.tempFilters.set({});
    this.selectedColumns.set(new Set());
  }

  // Aplicar filtros y cerrar
  applyFilters(): void {
    this.filtersApplied.emit(this.tempFilters());
    this.closed.emit();
  }

  // Cerrar sin aplicar
  close(): void {
    this.closed.emit();
  }

  // Cerrar al hacer click en el backdrop
  onBackdropClick(event: MouseEvent): void {
    if (this.totalSelectedFilters() > 0) return;
    if (event.target === event.currentTarget) {
      this.close();
    }
  }
}
