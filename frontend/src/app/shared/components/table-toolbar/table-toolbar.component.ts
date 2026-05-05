import {
  Component,
  input,
  output,
  computed,
  signal,
  effect,
  OnDestroy,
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
  ExternalFilterOptions,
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
export class TableToolbarComponent implements OnDestroy {
  // Inputs
  headers = input.required<TableHeader[]>();
  rows = input.required<TableRow[]>();
  hasPendingChanges = input<boolean>(false);
  /** When false, "Configurar campo" button is disabled with tooltip */
  hasColumns = input<boolean>(true);
  /**
   * When true, the toolbar skips local filtering and instead emits
   * `serverSearch` events so the parent can reload data from the backend.
   */
  serverSearchMode = input<boolean>(false);
  /**
   * When true, applying filters emits `serverFiltersApplied` instead of
   * filtering rows locally. Intended to be used together with serverSearchMode.
   */
  serverFilterMode = input<boolean>(false);
  /**
   * When provided, the filter modal uses these pre-fetched options instead of
   * deriving them from the currently visible rows. Opt-in: only set this when
   * server-filter mode is active and options have been fetched from backend.
   */
  externalFilterOptions = input<ExternalFilterOptions | null>(null);
  filterModalLoading = input<boolean>(false);
  /**
   * Total records in the server-side dataset (full phase count).
   * Forwarded to filter-modal so the footer shows the correct context count.
   */
  filterModalTotalItems = input<number | null>(null);

  // Outputs
  filteredData = output<TableRow[]>();
  exportRequested = output<'csv' | 'excel'>();
  importRequested = output<void>();
  addFieldRequested = output<void>();
  bulkEditRequested = output<void>();
  refreshRequested = output<void>();
  configRequested = output<void>();
  configurarCampoRequested = output<void>();
  /** Emitted (debounced) when serverSearchMode=true and the search term changes */
  serverSearch = output<string>();
  /** Emitted when serverFilterMode=true and filters change (fieldName → values[]) */
  serverFiltersApplied = output<Record<string, string[]>>();
  /**
   * Emitted when the filter modal is about to open. Parent can use this to
   * fetch backend filter options before the modal is visible.
   */
  filterModalOpening = output<void>();

  // State
  searchTerm = signal('');
  isFilterModalOpen = signal(false);
  isActionsMenuOpen = signal(false);
  appliedFilters = signal<AppliedFilters>({});

  private _debounceTimer: ReturnType<typeof setTimeout> | null = null;

  // Cuenta total de filtros activos
  activeFiltersCount = computed(() => {
    const filters = this.appliedFilters();
    return Object.values(filters).reduce((sum, set) => sum + set.size, 0);
  });

  // Computed que calcula los datos filtrados reactivamente (búsqueda + filtros)
  // Only used in local-search mode (serverSearchMode = false)
  readonly filteredResult = computed(() => {
    const rowsData = this.rows();
    const search = this.searchTerm().trim();
    const filters = this.appliedFilters();
    let result = [...rowsData];

    // Skip local search when in server-search mode
    if (!this.serverSearchMode()) {
      // 1. Aplicar búsqueda (global o múltiple)
      if (search) {
        result = this.applySearch(result, search);
      }
    }

    // 2. Aplicar filtros de columna (del modal) — skip when in server filter mode
    if (!this.serverFilterMode()) {
      Object.entries(filters).forEach(([key, selectedValues]) => {
        if (selectedValues.size > 0) {
          result = result.filter((row) => {
            const value = String(row[key] ?? '');
            return selectedValues.has(value);
          });
        }
      });
    }

    return result;
  });

  constructor() {
    // Efecto para emitir datos filtrados cuando cambie el computed.
    // In pure server-side mode (both serverSearchMode and serverFilterMode),
    // skip local emission — the parent manages state directly from backend responses.
    effect(() => {
      const filtered = this.filteredResult();
      if (this.serverSearchMode() && this.serverFilterMode()) {
        return;
      }
      setTimeout(() => this.filteredData.emit(filtered), 0);
    });
  }

  ngOnDestroy(): void {
    if (this._debounceTimer !== null) {
      clearTimeout(this._debounceTimer);
    }
  }

  // Normaliza espacios: múltiples espacios → uno solo
  private normalizeSpaces(str: string): string {
    return str.replace(/\s+/g, ' ').trim();
  }

  /**
   * Clasifica el término de búsqueda y aplica la estrategia correspondiente:
   *  - Con comas      → legacy: múltiples valores separados por coma (contains each)
   *  - Con letras     → frase única: búsqueda global contiene (persona/nombre)
   *  - Solo numérico  → múltiples cédulas separadas por espacios (contains each)
   */
  private applySearch(rows: TableRow[], search: string): TableRow[] {
    const hasCommas = search.includes(',');

    if (hasCommas) {
      // Legacy: búsqueda múltiple separada por comas
      const searchValues = search
        .split(',')
        .map((v) => this.normalizeSpaces(v.toLowerCase()))
        .filter((v) => v.length > 0);

      return rows.filter((row) =>
        Object.values(row).some((cellValue) => {
          const cellStr = this.normalizeSpaces(
            String(cellValue ?? '').toLowerCase(),
          );
          return searchValues.some((sv) => cellStr.includes(sv));
        }),
      );
    }

    const hasLetters = /[a-záéíóúüñA-ZÁÉÍÓÚÜÑ]/.test(search);

    if (hasLetters) {
      // Búsqueda por nombre/frase: todos los tokens deben estar presentes
      const searchLower = this.normalizeSpaces(search.toLowerCase());
      return rows.filter((row) =>
        Object.values(row).some((cellValue) => {
          const cellStr = this.normalizeSpaces(
            String(cellValue ?? '').toLowerCase(),
          );
          return cellStr.includes(searchLower);
        }),
      );
    }

    // Solo tokens numéricos separados por espacios → múltiples cédulas
    const tokens = this.normalizeSpaces(search)
      .split(' ')
      .filter((t) => t.length > 0);

    if (tokens.length === 1) {
      // Un solo token numérico: contains simple
      return rows.filter((row) =>
        Object.values(row).some((cellValue) =>
          String(cellValue ?? '').includes(tokens[0]),
        ),
      );
    }

    // Varios tokens numéricos: OR — al menos uno coincide (contains)
    return rows.filter((row) =>
      tokens.some((token) =>
        Object.values(row).some((cellValue) =>
          String(cellValue ?? '').includes(token),
        ),
      ),
    );
  }

  // Maneja cambio en el input de búsqueda
  onSearchChange(value: string): void {
    this.searchTerm.set(value);

    if (this.serverSearchMode()) {
      const normalizedForServer = this.normalizeSpaces(value);

      // Debounce the server search emission
      if (this._debounceTimer !== null) {
        clearTimeout(this._debounceTimer);
      }
      this._debounceTimer = setTimeout(() => {
        this.serverSearch.emit(normalizedForServer);
        this._debounceTimer = null;
      }, 400);
    }
  }

  // Abre el modal de filtros
  openFilterModal(): void {
    this.filterModalOpening.emit();
    this.isFilterModalOpen.set(true);
  }

  // Cierra el modal de filtros
  closeFilterModal(): void {
    this.isFilterModalOpen.set(false);
  }

  // Aplica los filtros desde el modal
  onFiltersApplied(filters: AppliedFilters): void {
    this.appliedFilters.set(filters);

    if (this.serverFilterMode()) {
      // Convert Set<string> → string[] and emit for backend.
      // If externalFilterOptions are present, expand each selected normalized value to
      // all its raw DB variants so the backend query matches all case/space variants.
      const extOptions = this.externalFilterOptions();
      const serialized: Record<string, string[]> = {};

      for (const [key, values] of Object.entries(filters)) {
        if (values.size === 0) continue;

        if (extOptions !== null) {
          // Build a map from normalized value → rawVariants for this column
          const colFilter = extOptions.find((f) => f.key === key);
          if (colFilter) {
            const rawVariantsMap = new Map<string, string[]>();
            for (const opt of colFilter.options) {
              rawVariantsMap.set(opt.value, opt.rawVariants ?? [opt.value]);
            }
            const expanded = new Set<string>();
            for (const v of values) {
              const variants = rawVariantsMap.get(v);
              if (variants && variants.length > 0) {
                variants.forEach((rv) => expanded.add(rv));
              } else {
                expanded.add(v); // fallback: keep as-is (e.g. __EMPTY__)
              }
            }
            serialized[key] = Array.from(expanded);
            continue;
          }
        }

        serialized[key] = Array.from(values);
      }

      this.serverFiltersApplied.emit(serialized);
    }
  }

  // Limpia TODO (búsqueda + filtros)
  clearAll(): void {
    this.searchTerm.set('');
    this.appliedFilters.set({});
    if (this.serverSearchMode()) {
      if (this._debounceTimer !== null) {
        clearTimeout(this._debounceTimer);
        this._debounceTimer = null;
      }
      this.serverSearch.emit('');
    }
    if (this.serverFilterMode()) {
      this.serverFiltersApplied.emit({});
    }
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
