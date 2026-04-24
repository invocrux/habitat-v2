import { Component, DestroyRef, HostListener, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { EMPTY, catchError, finalize, firstValueFrom, take } from 'rxjs';
import { backdropAnimation, modalContentAnimation } from '@shared/animations/modal.animations';
import { ModalFooterComponent } from '@shared/components/modal-footer/modal-footer.component';
import { ModalHeaderComponent } from '@shared/components/modal-header/modal-header.component';
import { LoadingStateComponent } from '@shared/components/loading-state/loading-state.component';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';
import { FormSelectComponent, SelectOption } from '@shared/components/form-select/form-select.component';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { ColumnaProyectoResponse, FasesService } from '@features/fases/services/fases.service';
import {
  ConfigTablaFiltros,
  ConsolidadoService,
  TablaConsolidada,
} from '../../services/consolidado.service';

interface AvailableColumn {
  id: string;
  label: string;
  dataType: string;
  fase: string;
}

interface CondicionFila {
  columnaId: string;
  columnaLabel: string;
  valores: string[];
}

interface FilaConstruida {
  nombre: string;
  condiciones: CondicionFila[];
  cantidad: number;
}

interface ConfigTablaFiltrosPayload {
  modoConstruccion: 'RESPONSABLE' | 'PROYECTO';
  filtroResponsable?: {
    columnaId: string;
    columnaLabel: string;
    valor: string;
  };
  filas: {
    nombre: string;
    condiciones: CondicionFila[];
  }[];
}

export interface CreateTablePayload {
  tableName: string;
  tipo: 'AGREGACION';
  selectedColumns: { id: string; label: string; fase: string }[];
  config: ConfigTablaFiltrosPayload;
  autoCharts: boolean;
  /** Si está definido, el padre debe persistir con PUT (actualizar) en lugar de POST (crear). */
  editTablaId?: string;
}

@Component({
  selector: 'app-crear-tabla-dinamica-modal',
  standalone: true,
  imports: [NgIcon, DecimalPipe, ReactiveFormsModule, ModalHeaderComponent, ModalFooterComponent, LoadingStateComponent, FormFieldComponent, FormSelectComponent],
  templateUrl: './crear-tabla-dinamica-modal.component.html',
  styleUrl: './crear-tabla-dinamica-modal.component.scss',
  animations: [backdropAnimation, modalContentAnimation],
})
export class CrearTablaDinamicaModalComponent {
  private readonly fasesService = inject(FasesService);
  private readonly consolidadoService = inject(ConsolidadoService);
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly destroyRef = inject(DestroyRef);

  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private previewRequestId = 0;

  isOpen = input<boolean>(false);
  isSaving = input<boolean>(false);
  /** Tabla a precargar en el asistente (solo tablas AGREGACION con config de filas). */
  tablaEditar = input<TablaConsolidada | null>(null);

  closed = output<void>();
  confirmed = output<CreateTablePayload>();

  readonly headerTitle = computed(() =>
    this.tablaEditar() ? 'Editar tabla dinámica' : 'Construir tabla dinamica',
  );
  readonly headerSubtitle = computed(() =>
    this.tablaEditar()
      ? 'Modificá filtros, filas o el nombre de la tabla y guardá los cambios.'
      : 'Definí filtros por filas para contar beneficiarios de forma flexible.',
  );
  readonly footerSaveLabel = computed(() => (this.tablaEditar() ? 'Guardar cambios' : 'Crear Tabla'));
  readonly savingOverlayTitle = computed(() => (this.tablaEditar() ? 'Guardando cambios' : 'Creando tabla'));

  readonly currentStep = signal(1);
  readonly modoConstruccion = signal<'RESPONSABLE' | 'PROYECTO' | null>(null);

  readonly tableNameControl = new FormControl('', [Validators.required, Validators.minLength(3)]);
  readonly draftNameControl = new FormControl('', [Validators.required, Validators.minLength(2)]);
  readonly isTableNameValid = signal(false);
  readonly isDraftNameValid = signal(false);

  readonly autoCharts = signal(true);
  readonly isLoading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly availableColumns = signal<AvailableColumn[]>([]);

  readonly responsableColumnId = signal<string | null>(null);
  readonly responsableValue = signal<string | null>(null);
  readonly responsableValues = signal<string[]>([]);
  readonly loadingResponsableValues = signal(false);
  readonly responsableControl = new FormControl('');

  readonly selectedColumnIds = signal<string[]>([]);
  readonly columnValuesCache = signal<Record<string, string[]>>({});
  readonly columnHasEmptyCache = signal<Record<string, boolean>>({});
  readonly selectedValuesByColumn = signal<Record<string, string[]>>({});
  readonly loadingValuesByColumn = signal<Record<string, boolean>>({});

  readonly draftCantidad = signal<number | null>(null);
  readonly calculandoCantidad = signal(false);
  readonly filasConstruidas = signal<FilaConstruida[]>([]);

  readonly contextMenuVisible = signal(false);
  readonly contextMenuPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  private contextMenuFilaIndex = -1;

  readonly finalStep = computed(() =>
    this.modoConstruccion() === 'RESPONSABLE' ? 3 : 2,
  );

  readonly isLastStep = computed(() => this.currentStep() === this.finalStep());

  readonly pasos = computed(() => {
    if (this.modoConstruccion() === 'RESPONSABLE') {
      return [
        { number: 1, label: 'Tipo' },
        { number: 2, label: 'Responsable' },
        { number: 3, label: 'Filas' },
      ];
    }

    return [
      { number: 1, label: 'Tipo' },
      { number: 2, label: 'Filas' },
    ];
  });

  readonly columnasBorrador = computed(() =>
    this.selectedColumnIds()
      .map((id) => this.availableColumns().find((col) => col.id === id))
      .filter((col): col is AvailableColumn => !!col),
  );

  readonly condicionesBorrador = computed<CondicionFila[]>(() => {
    const selectedValues = this.selectedValuesByColumn();

    return this.columnasBorrador()
      .map((col) => {
        const valores = selectedValues[col.id] ?? [];
        return {
          columnaId: col.id,
          columnaLabel: col.label,
          valores,
        };
      });
  });

  readonly canAddRow = computed(() => {
    return this.isDraftNameValid()
      && this.columnasBorrador().length > 0
      && this.condicionesBorrador().length === this.columnasBorrador().length
      && this.condicionesBorrador().every((c) => c.valores.length > 0)
      && this.draftCantidad() !== null
      && !this.calculandoCantidad();
  });

  readonly responsableSelectOptions = computed<SelectOption[]>(() =>
    this.responsableValues().map((v) => ({ value: v, label: v }))
  );

  readonly canContinue = computed(() => {
    const step = this.currentStep();

    if (step === 1) {
      return this.modoConstruccion() !== null;
    }

    if (step === 2 && this.modoConstruccion() === 'RESPONSABLE') {
      return !!this.responsableColumnId() && !!this.responsableValue();
    }

    return this.isTableNameValid() && (this.filasConstruidas().length > 0 || this.canAddRow());
  });

  constructor() {
    this.tableNameControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.isTableNameValid.set(this.tableNameControl.valid));

    this.draftNameControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.isDraftNameValid.set(this.draftNameControl.valid));

    this.responsableControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((v) => this.responsableValue.set(v || null));

    this.isTableNameValid.set(this.tableNameControl.valid);
    this.isDraftNameValid.set(this.draftNameControl.valid);

    effect(() => {
      const isOpen = this.isOpen();
      const projectId = this.selectedProjectService.projectId();
      const tablaEd = this.tablaEditar();

      if (!isOpen) {
        return;
      }

      if (!projectId) {
        this.availableColumns.set([]);
        this.loadError.set('No hay proyecto seleccionado.');
        return;
      }

      this.resetModal();
      this.loadColumns(projectId, tablaEd ?? undefined);
    });

    effect(() => {
      this.currentStep();
      this.columnasBorrador();
      this.condicionesBorrador();
      this.responsableColumnId();
      this.responsableValue();
      this.modoConstruccion();
      this.programarCalculoCantidad();
    });
  }

  seleccionarModo(modo: 'RESPONSABLE' | 'PROYECTO'): void {
    this.modoConstruccion.set(modo);
    this.responsableColumnId.set(null);
    this.responsableValue.set(null);
    this.responsableControl.setValue('', { emitEvent: false });
    this.responsableValues.set([]);
  }

  toggleAutoCharts(): void {
    this.autoCharts.update((value) => !value);
  }

  nextStep(): void {
    if (!this.canContinue()) return;

    if (this.isLastStep()) {
      this.onConfirm();
      return;
    }

    this.currentStep.update((step) => step + 1);
  }

  previousStep(): void {
    if (this.currentStep() <= 1) {
      return;
    }

    this.currentStep.update((step) => step - 1);
  }

  seleccionarColumnaResponsable(columnaId: string): void {
    if (this.responsableColumnId() === columnaId) {
      return;
    }

    this.responsableColumnId.set(columnaId);
    this.responsableValue.set(null);
    this.responsableControl.setValue('', { emitEvent: false });
    this.responsableValues.set([]);
    this.cargarValoresResponsable(columnaId);
  }

  seleccionarValorResponsable(valor: string): void {
    this.responsableValue.set(valor || null);
  }

  toggleColumnaBorrador(columnaId: string): void {
    const current = this.selectedColumnIds();
    if (current.includes(columnaId)) {
      this.selectedColumnIds.set(current.filter((id) => id !== columnaId));

      const selectedValues = { ...this.selectedValuesByColumn() };
      delete selectedValues[columnaId];
      this.selectedValuesByColumn.set(selectedValues);

      const hasEmptyCache = { ...this.columnHasEmptyCache() };
      delete hasEmptyCache[columnaId];
      this.columnHasEmptyCache.set(hasEmptyCache);
      return;
    }

    this.selectedColumnIds.set([...current, columnaId]);
    this.cargarValoresColumna(columnaId);
  }

  toggleValueChip(columnaId: string, valor: string): void {
    const current = this.selectedValuesByColumn()[columnaId] ?? [];

    // "Vacíos" es exclusivo: al activarse deselecciona los demás
    if (valor === '__EMPTY__') {
      const next = current.includes('__EMPTY__') ? [] : ['__EMPTY__'];
      this.selectedValuesByColumn.update((prev) => ({ ...prev, [columnaId]: next }));
      return;
    }

    // Valor real: toggle estándar. Si "__EMPTY__" estaba activo, lo quitamos
    const sinVacios = current.filter((v) => v !== '__EMPTY__');
    const updated = sinVacios.includes(valor)
      ? sinVacios.filter((v) => v !== valor)
      : [...sinVacios, valor];
    this.selectedValuesByColumn.update((prev) => ({ ...prev, [columnaId]: updated }));
  }

  selectAllValues(columnaId: string): void {
    if (this.areAllValuesSelected(columnaId)) {
      this.selectedValuesByColumn.update((prev) => ({ ...prev, [columnaId]: [] }));
      return;
    }
    const opciones = this.columnValuesCache()[columnaId] ?? [];
    const tieneVacios = this.columnHasEmptyCache()[columnaId] === true;
    const todos = tieneVacios ? [...opciones, '__EMPTY__'] : [...opciones];
    this.selectedValuesByColumn.update((prev) => ({ ...prev, [columnaId]: todos }));
  }

  areAllValuesSelected(columnaId: string): boolean {
    const opciones = this.columnValuesCache()[columnaId] ?? [];
    const tieneVacios = this.columnHasEmptyCache()[columnaId] === true;
    const seleccionados = this.selectedValuesByColumn()[columnaId] ?? [];
    const totalEsperado = opciones.length + (tieneVacios ? 1 : 0);
    return totalEsperado > 0 && seleccionados.length === totalEsperado;
  }

  isColumnSelected(columnaId: string): boolean {
    return this.selectedColumnIds().includes(columnaId);
  }

  isValueSelected(columnaId: string, valor: string): boolean {
    return (this.selectedValuesByColumn()[columnaId] ?? []).includes(valor);
  }

  getColumnValues(columnaId: string): string[] {
    return this.columnValuesCache()[columnaId] ?? [];
  }

  columnTieneVacios(columnaId: string): boolean {
    return this.columnHasEmptyCache()[columnaId] === true;
  }

  isLoadingColumnValues(columnaId: string): boolean {
    return this.loadingValuesByColumn()[columnaId] === true;
  }

  agregarNuevaFila(): void {
    if (!this.canAddRow()) {
      return;
    }

    const nombre = (this.draftNameControl.value ?? '').trim();
    const condiciones = this.condicionesBorrador();
    const cantidad = this.draftCantidad() ?? 0;

    this.filasConstruidas.update((current) => [
      ...current,
      {
        nombre,
        condiciones,
        cantidad,
      },
    ]);

    this.draftNameControl.reset('');
    this.selectedColumnIds.set([]);
    this.selectedValuesByColumn.set({});
    this.draftCantidad.set(null);
    this.calculandoCantidad.set(false);
  }

  eliminarFila(index: number): void {
    this.filasConstruidas.update((current) => current.filter((_, i) => i !== index));
  }

  onFilaContextMenu(event: MouseEvent, index: number): void {
    event.preventDefault();
    this.contextMenuFilaIndex = index;
    this.contextMenuPos.set({ x: event.clientX, y: event.clientY });
    this.contextMenuVisible.set(true);
  }

  onContextEliminar(): void {
    if (this.contextMenuFilaIndex >= 0) {
      this.eliminarFila(this.contextMenuFilaIndex);
    }
    this.contextMenuVisible.set(false);
    this.contextMenuFilaIndex = -1;
  }

  /** Quita la fila de la tabla y copia nombre + condiciones al borrador para corregir chips y volver a agregar. */
  onContextEditar(): void {
    const idx = this.contextMenuFilaIndex;
    if (idx < 0) return;
    const fila = this.filasConstruidas()[idx];
    if (!fila) return;
    this.contextMenuVisible.set(false);
    this.contextMenuFilaIndex = -1;
    this.eliminarFila(idx);
    void this.cargarFilaEnBorradorDesdeFila(fila);
  }

  private async cargarFilaEnBorradorDesdeFila(fila: FilaConstruida): Promise<void> {
    const projectId = this.selectedProjectService.projectId();
    if (!projectId) return;

    this.draftNameControl.setValue(fila.nombre, { emitEvent: true });
    this.isDraftNameValid.set(this.draftNameControl.valid);

    const columnOrder = fila.condiciones.map((c) => c.columnaId);
    this.selectedColumnIds.set(columnOrder);

    const preserved: Record<string, string[]> = {};
    for (const c of fila.condiciones) {
      preserved[c.columnaId] = [...c.valores];
    }

    for (const colId of columnOrder) {
      if (!this.columnValuesCache()[colId]) {
        try {
          const res = await firstValueFrom(
            this.consolidadoService.obtenerValoresUnicosCampo(projectId, colId).pipe(take(1)),
          );
          this.columnValuesCache.update((prev) => ({ ...prev, [colId]: res.valores }));
          this.columnHasEmptyCache.update((prev) => ({ ...prev, [colId]: res.tieneVacios }));
        } catch {
          this.columnValuesCache.update((prev) => ({ ...prev, [colId]: [] }));
        }
      }
    }

    this.selectedValuesByColumn.set(preserved);
    this.programarCalculoCantidad();
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeContextMenu(): void {
    this.contextMenuVisible.set(false);
    this.contextMenuFilaIndex = -1;
  }

  onClose(): void {
    this.closed.emit();
  }

  // Dirty: user has started configuring the table
  readonly hasUnsavedChanges = computed(() =>
    this.modoConstruccion() !== null ||
    (this.tableNameControl.value ?? '').trim().length > 0 ||
    this.filasConstruidas().length > 0,
  );

  onBackdropClick(event: MouseEvent): void {
    if (this.hasUnsavedChanges()) return;
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.onClose();
    }
  }

  onConfirm(): void {
    if (!this.canContinue() || !this.isLastStep()) {
      return;
    }

    const modo = this.modoConstruccion();
    if (!modo) {
      return;
    }

    // Si el borrador es válido y no fue guardado explícitamente, lo incluimos
    if (this.canAddRow()) {
      this.agregarNuevaFila();
    }

    const config: ConfigTablaFiltrosPayload = {
      modoConstruccion: modo,
      filas: this.filasConstruidas().map((fila) => ({
        nombre: fila.nombre,
        condiciones: fila.condiciones,
      })),
    };

    if (modo === 'RESPONSABLE') {
      const columnaId = this.responsableColumnId();
      const valor = this.responsableValue();
      if (!columnaId || !valor) {
        return;
      }

      config.filtroResponsable = {
        columnaId,
        columnaLabel: this.getColumnLabel(columnaId),
        valor,
      };
    }

    const editId = this.tablaEditar()?.id;
    this.confirmed.emit({
      tableName: (this.tableNameControl.value ?? '').trim(),
      tipo: 'AGREGACION',
      selectedColumns: [],
      config,
      autoCharts: this.autoCharts(),
      ...(editId ? { editTablaId: editId } : {}),
    });
  }

  getStepClasses(stepNumber: number): string {
    if (stepNumber < this.currentStep()) {
      return 'bg-emerald-500 text-white';
    }
    if (stepNumber === this.currentStep()) {
      return 'bg-primary-500 text-white';
    }
    return 'bg-slate-200 text-slate-500';
  }

  getStepLabelClasses(stepNumber: number): string {
    if (stepNumber <= this.currentStep()) {
      return 'text-primary-600 font-semibold';
    }
    return 'text-slate-400';
  }

  private loadColumns(projectId: string, tablaHidratar?: TablaConsolidada): void {
    this.isLoading.set(true);
    this.loadError.set(null);

    this.fasesService
      .obtenerColumnasProyecto(projectId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.availableColumns.set([]);
          this.loadError.set(error?.error?.error ?? 'No se pudieron cargar las columnas del proyecto.');
          this.isLoading.set(false);
          return EMPTY;
        }),
      )
      .subscribe({
        next: async (response) => {
          this.availableColumns.set(this.buildColumns(response.columns));
          if (tablaHidratar) {
            await this.applyEditingTable(tablaHidratar);
          }
          this.isLoading.set(false);
        },
      });
  }

  private async applyEditingTable(tabla: TablaConsolidada): Promise<void> {
    const projectId = this.selectedProjectService.projectId();
    const raw = tabla.config;
    if (!projectId || !raw || !('filas' in raw) || !Array.isArray((raw as ConfigTablaFiltros).filas)) {
      return;
    }
    const filtros = raw as ConfigTablaFiltros;

    this.modoConstruccion.set(filtros.modoConstruccion);
    this.tableNameControl.setValue(tabla.nombre, { emitEvent: true });
    this.autoCharts.set(tabla.autoCharts);

    if (filtros.modoConstruccion === 'RESPONSABLE' && filtros.filtroResponsable) {
      const fr = filtros.filtroResponsable;
      this.responsableColumnId.set(fr.columnaId);
      try {
        const res = await firstValueFrom(
          this.consolidadoService.obtenerValoresUnicosCampo(projectId, fr.columnaId).pipe(take(1)),
        );
        this.responsableValues.set(res.valores);
        this.responsableControl.setValue(fr.valor, { emitEvent: true });
        this.responsableValue.set(fr.valor);
      } catch {
        this.responsableValues.set([]);
      }
    }

    const columnIdsNeeded = new Set<string>();
    for (const fila of filtros.filas) {
      for (const c of fila.condiciones) {
        columnIdsNeeded.add(c.columnaId);
      }
    }
    for (const colId of columnIdsNeeded) {
      try {
        const res = await firstValueFrom(
          this.consolidadoService.obtenerValoresUnicosCampo(projectId, colId).pipe(take(1)),
        );
        this.columnValuesCache.update((prev) => ({ ...prev, [colId]: res.valores }));
        this.columnHasEmptyCache.update((prev) => ({ ...prev, [colId]: res.tieneVacios }));
      } catch {
        this.columnValuesCache.update((prev) => ({ ...prev, [colId]: [] }));
      }
    }

    const filtroResponsablePayload =
      filtros.modoConstruccion === 'RESPONSABLE' && filtros.filtroResponsable
        ? { columnaId: filtros.filtroResponsable.columnaId, valor: filtros.filtroResponsable.valor }
        : undefined;

    const filasConCantidad: FilaConstruida[] = [];
    for (const fila of filtros.filas) {
      try {
        const { cantidad } = await firstValueFrom(
          this.consolidadoService
            .calcularCantidad(projectId, {
              condiciones: fila.condiciones.map((c) => ({ columnaId: c.columnaId, valores: c.valores })),
              filtroResponsable: filtroResponsablePayload,
            })
            .pipe(take(1)),
        );
        filasConCantidad.push({
          nombre: fila.nombre,
          condiciones: fila.condiciones.map((c) => ({
            columnaId: c.columnaId,
            columnaLabel: c.columnaLabel,
            valores: [...c.valores],
          })),
          cantidad,
        });
      } catch {
        filasConCantidad.push({
          nombre: fila.nombre,
          condiciones: fila.condiciones.map((c) => ({
            columnaId: c.columnaId,
            columnaLabel: c.columnaLabel,
            valores: [...c.valores],
          })),
          cantidad: 0,
        });
      }
    }

    this.filasConstruidas.set(filasConCantidad);
    this.selectedColumnIds.set([]);
    this.selectedValuesByColumn.set({});
    this.draftNameControl.reset('', { emitEvent: false });
    this.isDraftNameValid.set(this.draftNameControl.valid);
    this.draftCantidad.set(null);
    this.currentStep.set(this.finalStep());
  }

  private buildColumns(columns: ColumnaProyectoResponse[]): AvailableColumn[] {
    return [...columns]
      .filter((column) => !column.esIdentificador)
      .sort((a, b) => a.orden - b.orden)
      .map((column) => ({
        id: column.id,
        label: column.fieldName,
        dataType: column.dataType,
        fase: column.fase ?? 'FORMULACION',
      }));
  }

  private cargarValoresResponsable(columnaId: string): void {
    const projectId = this.selectedProjectService.projectId();
    if (!projectId) {
      return;
    }

    this.loadingResponsableValues.set(true);
    this.consolidadoService
      .obtenerValoresUnicosCampo(projectId, columnaId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.responsableValues.set([]);
          return EMPTY;
        }),
        finalize(() => this.loadingResponsableValues.set(false)),
      )
      .subscribe((response) => {
        this.responsableValues.set(response.valores);
      });
  }

  private cargarValoresColumna(columnaId: string): void {
    if (this.columnValuesCache()[columnaId]) {
      return;
    }

    const projectId = this.selectedProjectService.projectId();
    if (!projectId) {
      return;
    }

    this.loadingValuesByColumn.update((current) => ({ ...current, [columnaId]: true }));

    this.consolidadoService
      .obtenerValoresUnicosCampo(projectId, columnaId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.columnValuesCache.update((current) => ({ ...current, [columnaId]: [] }));
          return EMPTY;
        }),
        finalize(() => {
          this.loadingValuesByColumn.update((current) => ({ ...current, [columnaId]: false }));
        }),
      )
      .subscribe((response) => {
        const { valores, tieneVacios } = response;
        this.columnValuesCache.update((current) => ({ ...current, [columnaId]: valores }));
        this.columnHasEmptyCache.update((current) => ({ ...current, [columnaId]: tieneVacios }));

        if (valores.length === 1) {
          this.selectedValuesByColumn.update((current) => ({
            ...current,
            [columnaId]: [valores[0]],
          }));
        }
      });
  }

  private programarCalculoCantidad(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    if (!this.estaListoParaCalcularCantidad()) {
      this.previewRequestId += 1;
      this.calculandoCantidad.set(false);
      this.draftCantidad.set(null);
      return;
    }

    this.debounceTimer = setTimeout(() => {
      this.calcularCantidadActual();
    }, 220);
  }

  private estaListoParaCalcularCantidad(): boolean {
    if (this.currentStep() !== this.finalStep()) {
      return false;
    }

    if (this.columnasBorrador().length === 0) {
      return false;
    }

    if (this.condicionesBorrador().length !== this.columnasBorrador().length) {
      return false;
    }

    if (this.condicionesBorrador().some((c) => c.valores.length === 0)) {
      return false;
    }

    if (this.modoConstruccion() === 'RESPONSABLE') {
      return !!this.responsableColumnId() && !!this.responsableValue();
    }

    return true;
  }

  private calcularCantidadActual(): void {
    const projectId = this.selectedProjectService.projectId();
    if (!projectId) {
      return;
    }

    const requestId = ++this.previewRequestId;
    const condiciones = this.condicionesBorrador().map((condicion) => ({
      columnaId: condicion.columnaId,
      valores: condicion.valores,
    }));

    this.calculandoCantidad.set(true);

    const filtroResponsable = this.modoConstruccion() === 'RESPONSABLE' && this.responsableColumnId() && this.responsableValue()
      ? {
          columnaId: this.responsableColumnId()!,
          valor: this.responsableValue()!,
        }
      : undefined;

    this.consolidadoService
      .calcularCantidad(projectId, { condiciones, filtroResponsable })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          if (requestId === this.previewRequestId) {
            this.draftCantidad.set(null);
          }
          return EMPTY;
        }),
        finalize(() => {
          if (requestId === this.previewRequestId) {
            this.calculandoCantidad.set(false);
          }
        }),
      )
      .subscribe((response) => {
        if (requestId !== this.previewRequestId) {
          return;
        }
        this.draftCantidad.set(response.cantidad);
      });
  }

  private getColumnLabel(columnaId: string): string {
    return this.availableColumns().find((col) => col.id === columnaId)?.label ?? columnaId;
  }

  private resetModal(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    this.previewRequestId += 1;
    this.currentStep.set(1);
    this.modoConstruccion.set(null);

    this.tableNameControl.reset('');
    this.draftNameControl.reset('');
    this.isTableNameValid.set(this.tableNameControl.valid);
    this.isDraftNameValid.set(this.draftNameControl.valid);

    this.autoCharts.set(true);

    this.responsableColumnId.set(null);
    this.responsableValue.set(null);
    this.responsableControl.setValue('', { emitEvent: false });
    this.responsableValues.set([]);
    this.loadingResponsableValues.set(false);

    this.selectedColumnIds.set([]);
    this.columnValuesCache.set({});
    this.columnHasEmptyCache.set({});
    this.selectedValuesByColumn.set({});
    this.loadingValuesByColumn.set({});

    this.draftCantidad.set(null);
    this.calculandoCantidad.set(false);
    this.filasConstruidas.set([]);
  }
}
