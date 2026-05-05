import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, forkJoin, of, switchMap } from 'rxjs';

import { TableComponent, TableHeader, TableRow, ActionColumnConfig } from '@shared/components/table/table.component';
import { RowContextMenuComponent, ContextMenuPosition, RowContextAction } from '@shared/components/row-context-menu/row-context-menu.component';
import { HistorialModalComponent, HistorialItem } from '@shared/components/historial-modal/historial-modal.component';
import { FaseMenuComponent, FaseMenuPosition, FaseChangeEvent } from '@shared/components/fase-menu/fase-menu.component';
import { TableToolbarComponent } from '@shared/components/table-toolbar/table-toolbar.component';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { PageTitleComponent, BreadcrumbItem } from '@shared/components/page-title/page-title.component';
import { LoadingStateComponent } from '@shared/components/loading-state/loading-state.component';
import { HeaderService } from '@shared/services/header.service';
import { ErrorHandlerService } from '@shared/services/error-handler.service';
import { ToastService } from '@shared/services/toast.service';
import { ExportService } from '@shared/services/export.service';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { SupabaseRealtimeService } from '@core/services/supabase-realtime.service';

import { FasesService, HistorialItemResponse, ActualizarCampoRequest, ToggleEsBasicoResponse, ValoresUnicosCampoResponse } from '../../services/fases.service';
import { ExternalFilterOptions } from '@shared/components/filter-modal/filter-modal.component';
import { FaseType, FASE_CONFIG } from '../../utils/fase.config';
import { ImportProjectsModalComponent } from '@features/proyectos/components';
import { AddFieldModalComponent, AddFieldData, FieldEditInitData } from '@shared/components/add-field-modal/add-field-modal.component';
import { EditarPilaComponent, EditarPilaData } from '@shared/components/editar-pila/editar-pila.component';
import { ColumnContextMenuComponent, ColumnContextMenuPosition, ColumnContextMenuHeader } from '@shared/components/column-context-menu/column-context-menu.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { SelectOption } from '@shared/components/form-select/form-select.component';
import { Process, ProcessTypeOption } from '@features/proyectos/utils/proyecto.interface';
import { Header } from '@features/fases/utils';
import { ConfigurarProyectoModalComponent } from '@shared/components/configurar-proyecto-modal/configurar-proyecto-modal.component';
import { ConfigurarCampoModalComponent } from '@shared/components/configurar-campo-modal/configurar-campo-modal.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-fase-layout',
  imports: [
    CommonModule,
    TableComponent,
    TableToolbarComponent,
    AlertComponent,
    PageTitleComponent,
    LoadingStateComponent,
    ImportProjectsModalComponent,
    AddFieldModalComponent,
    EditarPilaComponent,
    RowContextMenuComponent,
    HistorialModalComponent,
    FaseMenuComponent,
    ColumnContextMenuComponent,
    ConfirmDeleteModalComponent,
    ConfigurarProyectoModalComponent,
    ConfigurarCampoModalComponent,
  ],
  templateUrl: './fase-layout.component.html',
  styleUrl: './fase-layout.component.scss',
})
export class FaseLayoutComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly headerService = inject(HeaderService);
  private readonly fasesService = inject(FasesService);
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly toast = inject(ToastService);
  private readonly exportService = inject(ExportService);
  private readonly realtimeService = inject(SupabaseRealtimeService);

  // Estado
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  readonly nombreProyecto = signal<string>('');

  // Loading UX: distinguir carga inicial de recargas subsecuentes
  private readonly hasLoadedOnce = signal(false);
  /** Full-page loading: solo en la carga inicial antes de que la UI esté disponible */
  readonly isInitialLoading = computed(() => this.isLoading() && !this.hasLoadedOnce());
  /** Inline loading: recarga con la tabla ya visible */
  readonly isInlineLoading = computed(() => this.isLoading() && this.hasLoadedOnce());

  // Datos de la tabla
  readonly headers = signal<TableHeader[]>([]);
  readonly rows = signal<TableRow[]>([]);
  readonly filteredRows = signal<TableRow[]>([]);

  // Headers originales del backend (para validación de importación)
  private readonly rawHeaders = signal<Header[]>([]);

  /** Expone las columnas del proyecto al template (para modales) */
  readonly projectColumns = computed(() => this.rawHeaders());

  // Modal de importación
  readonly showImportModal = signal(false);

  // Modal de configuración
  readonly showConfigModal = signal(false);
  readonly configModalBloqueante = signal(false);

  // Modal de configurar campo
  readonly showConfigurarCampoModal = signal(false);

  // Modal de agregar campo
  readonly showAddFieldModal = signal(false);

  // Modal de editar en pila
  readonly showEditarPilaModal = signal(false);

  // Context menu
  readonly showContextMenu = signal(false);
  readonly contextMenuPosition = signal<ContextMenuPosition>({ x: 0, y: 0 });
  readonly selectedBeneficiarioId = signal<string>('');

  // Modal de historial
  readonly showHistorialModal = signal(false);
  readonly historialData = signal<HistorialItem[]>([]);
  readonly isLoadingHistorial = signal(false);

  // Column context menu
  readonly showColumnContextMenu = signal(false);
  readonly columnContextMenuPosition = signal<ColumnContextMenuPosition>({ x: 0, y: 0 });
  readonly selectedColumnHeader = signal<ColumnContextMenuHeader>({ id: '', key: '', label: '', esIdentificador: false, esBasico: false, definesProcess: false, processType: null, stageNumber: null });
  readonly isTogglingEsBasico = signal(false);

  // Confirm delete modal
  readonly showConfirmDeleteModal = signal(false);
  readonly columnToDelete = signal<ColumnContextMenuHeader | null>(null);
  readonly isDeletingColumn = signal(false);

  // Edición de columna
  readonly showEditColumnModal = signal(false);
  readonly columnToEdit = signal<ColumnContextMenuHeader | null>(null);

  // EditData para el modal en modo edición
  readonly columnEditData = computed<FieldEditInitData | null>(() => {
    const col = this.columnToEdit();
    if (!col) return null;
    return {
      campoId: col.id,
      fieldName: col.label,
      definesProcess: col.definesProcess,
      processType: col.processType as any,
      stageNumber: col.stageNumber,
    };
  });

  // Menu de cambio de fase
  readonly showFaseMenu = signal(false);
  readonly faseMenuPosition = signal<FaseMenuPosition>({ x: 0, y: 0 });
  readonly selectedBeneficiarioForFase = signal<string>('');
  readonly isChangingFase = signal(false);

  // Paginación
  readonly currentPage = signal(1);
  readonly totalItems = signal(0);
  readonly limit = signal(100);

  // Búsqueda server-side
  readonly searchTerm = signal<string>('');

  // Filtros server-side (fieldName → valores seleccionados)
  readonly appliedFilters = signal<Record<string, string[]>>({});

  // Counter to guard against stale responses when multiple loadBeneficiarios() calls overlap
  private _loadGeneration = 0;

  // Opciones del modal de filtros cargadas desde backend (server-filter mode)
  readonly externalFilterOptions = signal<ExternalFilterOptions | null>(null);
  readonly isLoadingExternalFilterOptions = signal(false);

  // Fase actual (desde route data)
  readonly fase = signal<FaseType>('FORMULACION');

  // Config de la fase actual
  readonly faseConfig = computed(() => FASE_CONFIG[this.fase()]);

  // Proyecto seleccionado
  readonly proyectoId = computed(() => this.selectedProjectService.projectId());

  // Breadcrumbs para el header
  readonly breadcrumbs = computed<BreadcrumbItem[]>(() => [
    { label: 'Proyectos', route: '/proyectos' },
    { label: this.faseConfig().title },
  ]);

  // Opciones de tipo de proceso (calculado basado en campos existentes)
  readonly processTypeOptions = computed<ProcessTypeOption[]>(() => {
    const headers = this.rawHeaders();

    // Buscar si ya existe un campo con INICIO
    const hasInicio = headers.some(h => h.processType === 'INICIO');

    // Buscar si ya existe un campo con FIN
    const hasFin = headers.some(h => h.processType === 'FIN');

    return [
      { value: Process.INICIO, label: 'Inicio del proceso', disabled: hasInicio },
      { value: Process.ETAPA, label: 'Definir etapa del proceso', disabled: false },
      { value: Process.FIN, label: 'Fin del proceso', disabled: hasFin },
    ];
  });

  // Campos con etapa definida (para detección de conflictos en el modal)
  readonly existingStages = computed(() =>
    this.rawHeaders()
      .filter(h => h.processType === 'ETAPA' && h.stageNumber !== null)
      .map(h => ({ fieldName: h.fieldName, stageNumber: h.stageNumber! }))
  );

  // Siguiente número de etapa disponible (máximo permitido al agregar)
  readonly nextAvailableStage = computed<number>(() => {
    const stages = this.existingStages().map(s => s.stageNumber);
    if (stages.length === 0) return 1;
    return Math.max(...stages) + 1;
  });

  // Opciones de columnas para el modal de editar en pila
  readonly columnOptions = computed<SelectOption[]>(() => {
    return this.rawHeaders().map(h => ({
      value: h.fieldName,
      label: h.fieldName,
    }));
  });

  /** True cuando hay beneficiarios pero ninguna columna visible está configurada */
  readonly showUnconfiguredWarning = computed(
    () => this.totalItems() > 0 && this.headers().length === 0
  );

  /**
   * True si el proyecto tiene columnas en fases distintas a la actual.
   * Se usa para distinguir estado "sin estructura" de estado "reconstruible".
   */
  readonly hasOtherPhaseColumns = signal(false);

  /**
   * Estado de la fase cuando no hay columnas visibles pero sí beneficiarios:
   * - 'none': hay columnas configuradas (no aplica este estado)
   * - 'no_structure': no existe ninguna estructura de columnas aprovechable en el proyecto
   * - 'rebuildable': la fase no tiene columnas visibles pero el proyecto SÍ tiene
   *    columnas en otras fases (o podría reconstruirse con reimport)
   */
  readonly unconfiguredState = computed<'none' | 'no_structure' | 'rebuildable'>(() => {
    if (!this.showUnconfiguredWarning()) return 'none';
    return this.hasOtherPhaseColumns() ? 'rebuildable' : 'no_structure';
  });

  // Configuracion de la columna de accion "MOVER"
  readonly actionColumnConfig: ActionColumnConfig = {
    headerLabel: 'MOVER',
    icon: 'lucideArrowLeftRight',
    tooltip: 'Cambiar de fase',
    width: '80px',
  };

  // Campo identificador (para obtener la cedula de cada row)
  readonly campoIdentificador = computed(() => {
    const headers = this.rawHeaders();
    return headers.find(h => h.esIdentificador)?.fieldName || null;
  });

  // Indicador de cambios pendientes (detectados via Supabase Realtime)
  readonly hasPendingChanges = signal(false);

  // Referencias a modales para controlar estado de saving
  private readonly addFieldModal = viewChild(AddFieldModalComponent);
  private readonly editColumnModal = viewChild<AddFieldModalComponent>('editColumnModal');
  private readonly editarPilaModal = viewChild(EditarPilaComponent);

  // Referencia a la tabla para controlar estado de guardado
  private readonly beneficiariosTable = viewChild<TableComponent>('beneficiariosTable');

  constructor() {
    // Escuchar cambios de Supabase Realtime y activar indicador
    effect(() => {
      const change = this.realtimeService.beneficiariosChanged();
      if (change) {
        console.log('📡 Cambio detectado en beneficiarios, activando indicador');
        this.hasPendingChanges.set(true);
      }
    });
  }

  ngOnDestroy(): void {
    // Desuscribir de Realtime al salir del componente
    this.realtimeService.desuscribir();
  }

  ngOnInit(): void {
    // Obtener fase desde route data
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        const fase = data['fase'] as FaseType;
        if (fase) {
          this.fase.set(fase);
          this.updateHeader();
          this.loadBeneficiarios();
        }
      });

    // Recargar cuando cambie el proyecto seleccionado
    this.selectedProjectService.selectedProject$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.proyectoId()) {
          this.loadBeneficiarios();
        }
      });
  }

  private updateHeader(): void {
    const config = this.faseConfig();
    this.headerService.set({
      title: config.title,
      subtitle: config.subtitle,
    });
  }

  loadBeneficiarios(): void {
    const proyectoId = this.proyectoId();

    if (!proyectoId) {
      this.isLoading.set(false);
      this.error.set('No hay un proyecto seleccionado');
      return;
    }

    this.isLoading.set(true);
    this.error.set(null);

    // Capture generation for stale-response guard
    const generation = ++this._loadGeneration;

    const search = this.searchTerm().trim() || undefined;
    const filtros = this.appliedFilters();
    const hasFiltros = Object.keys(filtros).length > 0;

    this.fasesService
      .obtenerBeneficiarios({
        proyectoId,
        fase: this.fase(),
        page: this.currentPage(),
        limit: this.limit(),
        ...(search ? { search } : {}),
        ...(hasFiltros ? { filtros } : {}),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((response) => {
          // Si detectamos 0 headers pero sí beneficiarios, consultamos todas las columnas
          // del proyecto para saber si hay columnas en otras fases (estado "rebuildable")
          const hasZeroHeaders = (response.headers || []).length === 0;
          const hasBeneficiarios = (response.total || 0) > 0;
          if (hasZeroHeaders && hasBeneficiarios) {
            return this.fasesService
              .obtenerColumnasProyecto(proyectoId)
              .pipe(
                catchError(() => of(null)),
                switchMap((columnasResp) => {
                  const faseActual = this.fase();
                  const otherPhaseColumns = columnasResp?.columns?.filter(
                    (c: any) => c.seccion !== 'VISIBLE_TODAS' && c.seccion !== 'IDENTIFICADOR' && c.fase !== faseActual
                  ) ?? [];
                  this.hasOtherPhaseColumns.set(otherPhaseColumns.length > 0);
                  return of(response);
                }),
              );
          }
          this.hasOtherPhaseColumns.set(false);
          return of(response);
        }),
        catchError(this.errorHandler.handle),
        finalize(() => {
          // Only clear loading for the latest request
          if (generation === this._loadGeneration) {
            this.isLoading.set(false);
            // Mark that at least one load has been attempted — enables inline loading UX
            this.hasLoadedOnce.set(true);
          }
        }),
      )
      .subscribe((response) => {
        // Discard stale responses
        if (generation !== this._loadGeneration) return;

        this.nombreProyecto.set(response.nombreProyecto || '');

        // Guardar headers originales para validación de importación
        this.rawHeaders.set(response.headers || []);

        const mappedRows = this.mapRows(response.rows || []);
        const mappedHeaders = this.mapHeaders(response.headers || [], response.rows || []);
        this.headers.set(mappedHeaders);
        this.rows.set(mappedRows);
        this.filteredRows.set(mappedRows);
        this.totalItems.set(response.total || 0);

        // Si es FORMULACION y el proyecto no tiene ningún campo configurado (headers vacíos),
        // abrir modal como bloqueante. Usamos headers.length === 0 porque un proyecto
        // realmente nuevo no tiene ningún campo; uno configurado siempre tendrá al menos
        // los campos básicos/identificador con faseConfigurada=true.
        if (this.fase() === 'FORMULACION') {
          const sinCamposConfigurados = (response.headers || []).length === 0;
          if (sinCamposConfigurados) {
            this.configModalBloqueante.set(true);
            this.showConfigModal.set(true);
          }
        }

        // Suscribir a cambios de Realtime para este proyecto
        this.realtimeService.suscribirACambiosBeneficiarios(this.proyectoId()!);
      });
  }

  private mapHeaders(backendHeaders: Header[], rows: any[]): TableHeader[] {
    return backendHeaders.map((h) => ({
      key: h.fieldName,
      label: h.fieldName,
      width: this.calculateColumnWidth(h.fieldName, rows),
      dataType: h.dataType,
      opciones: h.opciones,
      definesProcess: h.definesProcess,
      processType: h.processType,
      stageNumber: h.stageNumber,
      id: h.id,
      esIdentificador: h.esIdentificador,
    }));
  }

  private mapRows(backendRows: any[]): TableRow[] {
    return backendRows
      .filter((row) => row.id !== null && row.id !== undefined)
      .map((row) => ({
        id: row.id,
        ...row.valores,
      }));
  }

  /**
   * Calcula el ancho de una columna basándose en el contenido.
   * - Considera el label del header y el valor más largo de los datos
   * - Usa ~10px por caracter + padding
   * - Mínimo: 50px, Máximo: 300px
   */
  private calculateColumnWidth(fieldName: string, rows: any[]): string {
    const MIN_WIDTH = 50;
    const MAX_WIDTH = 300;
    const CHAR_WIDTH = 10; // Aproximado para fuente de 14px
    const PADDING = 24; // Padding horizontal del cell

    // Longitud del header
    const headerLength = fieldName.length;

    // Longitud del valor más largo en los datos
    let maxValueLength = 0;
    for (const row of rows) {
      const value = row.valores?.[fieldName];
      if (value !== null && value !== undefined) {
        const valueStr = String(value);
        if (valueStr.length > maxValueLength) {
          maxValueLength = valueStr.length;
        }
      }
    }

    // Tomar el máximo entre header y contenido
    const maxLength = Math.max(headerLength, maxValueLength);

    // Calcular ancho y aplicar límites
    const calculatedWidth = maxLength * CHAR_WIDTH + PADDING;
    const finalWidth = Math.min(Math.max(calculatedWidth, MIN_WIDTH), MAX_WIDTH);

    return `${finalWidth}px`;
  }

  onFilteredData(filtered: TableRow[]): void {
    this.filteredRows.set(filtered);
  }

  onServerSearch(term: string): void {
    this.searchTerm.set(term);
    this.currentPage.set(1);
    this.loadBeneficiarios();
  }

  onServerFiltersApplied(filters: Record<string, string[]>): void {
    this.appliedFilters.set(filters);
    this.currentPage.set(1);
    this.loadBeneficiarios();
  }

  /**
   * Triggered when the filter modal is about to open.
   * Fetches unique values per column from backend so the modal
   * shows all possible options, not just those on the current page.
   */
  onFilterModalOpening(): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId) {
      this.isLoadingExternalFilterOptions.set(false);
      return;
    }

    // Get headers that have an ID (campos personalizados)
    const headers = this.rawHeaders().filter(h => h.id);
    if (headers.length === 0) {
      this.isLoadingExternalFilterOptions.set(false);
      return;
    }

    this.isLoadingExternalFilterOptions.set(true);

    const requests: Record<string, ReturnType<typeof this.fasesService.obtenerValoresUnicosCampo>> = {};
    headers.forEach(h => {
      requests[h.fieldName] = this.fasesService.obtenerValoresUnicosCampo(proyectoId, h.id!, this.fase());
    });

    forkJoin(requests)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          // If fetch fails, fall back to local derivation (don't block modal open)
          return of({} as Record<string, ValoresUnicosCampoResponse>);
        }),
        finalize(() => this.isLoadingExternalFilterOptions.set(false)),
      )
      .subscribe((results) => {
        const options: ExternalFilterOptions = [];

        headers.forEach(h => {
          const result = results[h.fieldName];
          if (!result) return;

          // Only show columns that have at least 2 distinct values
          // (includes empty sentinel if tieneVacios)
          const totalDistinct = (result.conteos ?? []).length + (result.tieneVacios ? 1 : 0);
          if (totalDistinct < 2) return;

          const filterOptions = result.conteos.map(c => ({
            value: c.valor,
            count: c.count,
            selected: false,
            rawVariants: c.rawVariants,
          }));

          if (result.tieneVacios) {
            // Prepend Vacíos with its real count
            filterOptions.unshift({ value: '__EMPTY__', count: result.countVacios ?? 0, selected: false, rawVariants: ['__EMPTY__'] });
          }

          options.push({
            key: h.fieldName,
            label: h.fieldName,
            options: filterOptions,
          });
        });

        this.externalFilterOptions.set(options.length > 0 ? options : null);
      });
  }

  onRefresh(): void {
    // Limpiar indicador de cambios pendientes
    this.hasPendingChanges.set(false);
    this.loadBeneficiarios();
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadBeneficiarios();
  }

  onExport(format: 'csv' | 'excel'): void {
    const rows = this.filteredRows();
    const headers = this.headers();

    if (rows.length === 0) {
      this.toast.warning({
        title: 'Sin datos',
        message: 'No hay datos para exportar',
      });
      return;
    }

    // Preparar datos para exportación
    const exportData = {
      columns: headers.map(h => ({ key: h.key, label: h.label })),
      rows: rows,
      filename: `${this.faseConfig().title.toLowerCase().replace(/\s+/g, '-')}_${this.formatDate(new Date())}`,
    };

    if (format === 'csv') {
      this.exportService.exportToCsv(exportData);
    } else {
      this.exportService.exportToExcel(exportData);
    }
  }

  /**
   * Formatea fecha para nombre de archivo: YYYY-MM-DD
   */
  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  onImport(): void {
    this.showImportModal.set(true);
  }

  onImportModalClosed(): void {
    this.showImportModal.set(false);
  }

  onImportCompleted(result: { id: string; nombre: string } | null): void {
    this.showImportModal.set(false);

    // Modo agregar a proyecto existente
    if (!result) {
      this.toast.success({
        title: 'Beneficiarios agregados',
        message: 'Los beneficiarios se importaron correctamente.',
      });
      this.loadBeneficiarios();
      return;
    }

    // Modo nuevo proyecto: seleccionar el proyecto, navegar a formulación y auto-abrir config
    this.selectedProjectService.select({ id: result.id, nombre: result.nombre });
    this.router.navigate(['/fases/formulacion']).then(() => {
      this.configModalBloqueante.set(true);
      this.showConfigModal.set(true);
    });
    this.toast.success({
      title: 'Proyecto importado',
      message: 'Configurá las columnas para comenzar a trabajar.',
    });
  }

  onConfigRequested(): void {
    this.configModalBloqueante.set(false);
    this.showConfigModal.set(true);
  }

  onConfigurarCampoRequested(): void {
    this.showConfigurarCampoModal.set(true);
  }

  onConfigurarCampoSaved(): void {
    this.showConfigurarCampoModal.set(false);
    this.loadBeneficiarios();
  }

  onConfigModalClosed(): void {
    this.showConfigModal.set(false);
    this.configModalBloqueante.set(false);
  }

  onConfigSaved(): void {
    this.showConfigModal.set(false);
    this.configModalBloqueante.set(false);
    this.toast.success({
      title: 'Configuración guardada',
      message: 'La estructura de columnas se guardó correctamente.',
    });
    this.loadBeneficiarios();
  }

  onAddField(): void {
    this.showAddFieldModal.set(true);
  }

  onAddFieldModalClosed(): void {
    this.showAddFieldModal.set(false);
  }

  onFieldAdded(data: AddFieldData): void {
    if (data.campoId) {
      this.onFieldUpdated(data);
    } else {
      this.onFieldCreated(data);
    }
  }

  private onFieldCreated(data: AddFieldData): void {
    this.fasesService
      .agregarCampo(data.proyectoId, {
        fase: data.fase,
        fieldName: data.fieldName,
        dataType: data.dataType,
        defaultValue: data.defaultValue,
        listOptions: data.listOptions,
        definesProcess: data.definesProcess,
        processType: data.processType,
        stageNumber: data.stageNumber,
        displacedField: data.displacedField,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          // Reset saving state on error
          this.addFieldModal()?.finishSaving();
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe((response) => {
        this.addFieldModal()?.finishSaving();
        this.showAddFieldModal.set(false);
        this.toast.success({
          title: 'Campo agregado',
          message: `El campo "${response.fieldName}" se creó correctamente.`,
        });
        // Refrescar la tabla para mostrar la nueva columna
        this.loadBeneficiarios();
      });
  }

  private onFieldUpdated(data: AddFieldData): void {
    const campoId = data.campoId!;
    const body: ActualizarCampoRequest = {
      fieldName: data.fieldName,
      listOptions: data.listOptions,
      definesProcess: data.definesProcess,
      processType: data.processType,
      stageNumber: data.stageNumber,
      displacedField: data.displacedField,
    };

    this.fasesService
      .actualizarCampo(data.proyectoId, campoId, body)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.editColumnModal()?.finishSaving();
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe((response) => {
        this.editColumnModal()?.finishSaving();
        this.showEditColumnModal.set(false);
        this.columnToEdit.set(null);
        this.toast.success({
          title: 'Columna actualizada',
          message: `La columna "${response.fieldName}" se actualizó correctamente.`,
        });
        this.loadBeneficiarios();
      });
  }

  onBulkEdit(): void {
    this.showEditarPilaModal.set(true);
  }

  onEditarPilaModalClosed(): void {
    this.showEditarPilaModal.set(false);
  }

  onBulkEditCompleted(data: EditarPilaData): void {
    this.fasesService
      .editarPila({
        proyectoId: data.proyectoId,
        cedulas: data.cedulas,
        columna: data.columna,
        valor: data.valor,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.editarPilaModal()?.finishSaving();
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe((response) => {
        this.editarPilaModal()?.finishSaving();
        this.showEditarPilaModal.set(false);

        if (response.notFound.length > 0) {
          this.toast.warning({
            title: 'Edición parcial',
            message: `Se actualizaron ${response.modified} beneficiarios. No se encontraron: ${response.notFound.slice(0, 3).join(', ')}${response.notFound.length > 3 ? '...' : ''}`,
          });
        } else {
          this.toast.success({
            title: 'Edición completada',
            message: `Se actualizaron ${response.modified} beneficiarios correctamente.`,
          });
        }

        // Refrescar la tabla para mostrar los cambios
        this.loadBeneficiarios();
      });
  }

  // ========================================
  // Context Menu & Historial
  // ========================================

  onRowContextMenu(event: { row: TableRow; position: { x: number; y: number } }): void {
    this.selectedBeneficiarioId.set(event.row['id']);
    this.contextMenuPosition.set(event.position);
    this.showContextMenu.set(true);
  }

  onContextMenuClosed(): void {
    this.showContextMenu.set(false);
  }

  onContextMenuAction(event: { action: RowContextAction; beneficiarioId: string }): void {
    this.showContextMenu.set(false);

    if (event.action === 'viewHistory') {
      this.openHistorialModal(event.beneficiarioId);
    }
    // Future: handle 'changePhase' action
  }

  onDeleteRow(beneficiarioId: string): void {
    this.showContextMenu.set(false);

    const proyectoId = this.proyectoId();
    if (!proyectoId) return;

    this.fasesService
      .eliminarBeneficiario(proyectoId, beneficiarioId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe(() => {
        this.toast.success({ message: 'Fila eliminada correctamente' });
        this.loadBeneficiarios();
      });
  }

  private openHistorialModal(beneficiarioId: string): void {
    this.showHistorialModal.set(true);
    this.selectedBeneficiarioId.set(beneficiarioId);
    this.isLoadingHistorial.set(true);
    this.historialData.set([]);

    this.fasesService
      .getHistorial(beneficiarioId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.isLoadingHistorial.set(false);
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe((response: HistorialItemResponse[]) => {
        this.isLoadingHistorial.set(false);
        // Map response to HistorialItem (they match, but explicit for clarity)
        this.historialData.set(response as HistorialItem[]);
      });
  }

  onHistorialModalClosed(): void {
    this.showHistorialModal.set(false);
    this.historialData.set([]);
  }

  // ========================================
  // Reorden de columnas
  // ========================================

  onColumnsReordered(reorderedHeaders: TableHeader[]): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId) return;

    const campos = reorderedHeaders
      .filter(h => h.id)
      .map((h, index) => ({ campoId: h.id!, nuevoOrden: index }));

    if (campos.length === 0) return;

    this.fasesService
      .reordenarCampos(proyectoId, campos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.errorHandler.handle),
      )
      .subscribe();
  }

  // ========================================
  // Guardado manual de celdas editadas
  // ========================================

  onSaveChanges(modifiedRows: TableRow[]): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId) {
      this.beneficiariosTable()?.setSaveStatus('error', 'No hay proyecto seleccionado');
      return;
    }

    // Convertir modifiedRows a formato del API
    const celdas = modifiedRows.map(row => {
      const { id, ...campos } = row;
      const cambios: Record<string, string> = {};
      for (const [key, value] of Object.entries(campos)) {
        cambios[key] = value !== null && value !== undefined ? String(value) : '';
      }
      return {
        beneficiarioId: id as string,
        cambios,
      };
    });

    this.fasesService
      .actualizarCeldas({ proyectoId, celdas })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.beneficiariosTable()?.setSaveStatus('error', 'Error al guardar');
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe((response) => {
        if (response.errors.length > 0) {
          this.beneficiariosTable()?.setSaveStatus('error', response.errors[0]);
        } else {
          this.beneficiariosTable()?.setSaveStatus('success');
          this.toast.success({
            title: 'Cambios guardados',
            message: 'Los datos se actualizaron correctamente.',
          });
        }
      });
  }

  // ========================================
  // Fase Menu (Cambio de fase individual)
  // ========================================

  onActionClicked(event: { row: TableRow; position: { x: number; y: number } }): void {
    this.selectedBeneficiarioForFase.set(event.row['id']);
    this.faseMenuPosition.set(event.position);
    this.showFaseMenu.set(true);
  }

  onFaseMenuClosed(): void {
    this.showFaseMenu.set(false);
  }

  // ========================================
  // Column Context Menu & Delete
  // ========================================

  onHeaderContextMenu(event: { header: TableHeader; position: { x: number; y: number } }): void {
    const h = event.header;
    // Buscar el rawHeader para obtener esBasico (no está en TableHeader)
    const raw = this.rawHeaders().find(r => r.id === h.id);
    this.selectedColumnHeader.set({
      id: h.id || '',
      key: h.key,
      label: h.label,
      esIdentificador: h.esIdentificador || false,
      esBasico: raw?.esBasico ?? false,
      definesProcess: h.definesProcess || false,
      processType: h.processType || null,
      stageNumber: h.stageNumber ?? null,
    });
    this.columnContextMenuPosition.set(event.position);
    this.showColumnContextMenu.set(true);
  }

  onColumnContextMenuClosed(): void {
    this.showColumnContextMenu.set(false);
  }

  onDeleteColumnRequested(header: ColumnContextMenuHeader): void {
    this.showColumnContextMenu.set(false);
    this.columnToDelete.set(header);
    this.showConfirmDeleteModal.set(true);
  }

  onEditColumnRequested(header: ColumnContextMenuHeader): void {
    this.showColumnContextMenu.set(false);
    this.columnToEdit.set(header);
    this.showEditColumnModal.set(true);
  }

  onToggleEsBasico(header: ColumnContextMenuHeader): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId || this.isTogglingEsBasico()) return;

    this.isTogglingEsBasico.set(true);
    this.showColumnContextMenu.set(false);

    this.fasesService
      .toggleEsBasico(proyectoId, header.id, header.esBasico, this.fase())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.isTogglingEsBasico.set(false);
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe((response: ToggleEsBasicoResponse) => {
        this.isTogglingEsBasico.set(false);
        const label = response.esBasico ? 'marcada' : 'desmarcada';
        this.toast.success({
          title: 'Columna básica actualizada',
          message: `"${response.fieldName}" fue ${label} como columna básica.`,
        });
        this.loadBeneficiarios();
      });
  }

  onEditColumnModalClosed(): void {
    this.showEditColumnModal.set(false);
    this.columnToEdit.set(null);
  }

  onConfirmDeleteCancelled(): void {
    this.showConfirmDeleteModal.set(false);
    this.columnToDelete.set(null);
  }

  onConfirmDeleteConfirmed(): void {
    const column = this.columnToDelete();
    const proyectoId = this.proyectoId();

    if (!column || !proyectoId) return;

    this.isDeletingColumn.set(true);

    this.fasesService
      .eliminarCampo(proyectoId, column.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.isDeletingColumn.set(false);
          this.showConfirmDeleteModal.set(false);
          this.columnToDelete.set(null);
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe(() => {
        this.isDeletingColumn.set(false);
        this.showConfirmDeleteModal.set(false);
        this.columnToDelete.set(null);
        this.toast.success({
          title: 'Columna eliminada',
          message: `La columna "${column.label}" se elimino correctamente.`,
        });
        this.loadBeneficiarios();
      });
  }

  onFaseSelected(event: FaseChangeEvent): void {
    this.showFaseMenu.set(false);

    // Obtener el valor del campo identificador para este beneficiario
    const rows = this.rows();
    const row = rows.find(r => r['id'] === event.beneficiarioId);

    if (!row) {
      this.toast.error({
        title: 'Error',
        message: 'No se encontró el beneficiario seleccionado.',
      });
      return;
    }

    const campoId = this.campoIdentificador();
    if (!campoId) {
      this.toast.error({
        title: 'Error',
        message: 'El proyecto no tiene un campo identificador definido.',
      });
      return;
    }

    const cedula = row[campoId];
    if (!cedula) {
      this.toast.error({
        title: 'Error',
        message: 'El beneficiario no tiene valor en el campo identificador.',
      });
      return;
    }

    const proyectoId = this.proyectoId();
    if (!proyectoId) {
      this.toast.error({
        title: 'Error',
        message: 'No hay un proyecto seleccionado.',
      });
      return;
    }

    // Llamar al backend
    this.isChangingFase.set(true);

    this.fasesService
      .cambiarFase({
        proyectoId,
        cedulas: [cedula],
        faseDestino: event.faseDestino,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.isChangingFase.set(false);
          return this.errorHandler.handle(error);
        }),
      )
      .subscribe((response) => {
        this.isChangingFase.set(false);

        if (response.moved > 0) {
          this.toast.success({
            title: 'Fase actualizada',
            message: `Beneficiario movido a ${response.faseDestino}.`,
          });
          // Refrescar la tabla
          this.loadBeneficiarios();
        } else {
          this.toast.warning({
            title: 'Sin cambios',
            message: 'No se pudo mover el beneficiario.',
          });
        }
      });
  }
}
