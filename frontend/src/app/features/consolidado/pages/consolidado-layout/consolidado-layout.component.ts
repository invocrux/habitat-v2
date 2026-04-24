import { Component, computed, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, finalize } from 'rxjs';
import { PageTitleComponent, BreadcrumbItem } from '@shared/components/page-title/page-title.component';
import { PrimaryButtonComponent } from '@shared/components/primary-button/primary-button.component';
import { IconButtonComponent } from '@shared/components/icon-button/icon-button.component';
import { LoadingStateComponent } from '@shared/components/loading-state/loading-state.component';
import { HeaderService } from '@shared/services/header.service';
import { ToastService } from '@shared/services/toast.service';
import { ExportService } from '@shared/services/export.service';
import { SelectedProjectService } from '@core/services/selected-project.service';
import {
  ConsolidadoService,
  TablaConsolidada,
  esTablaConsolidadaEditableEnModal,
} from '../../services/consolidado.service';
import { AlertDialogComponent } from '@shared/components/alert-dialog/alert-dialog.component';
import { CrearTablaDinamicaModalComponent, CreateTablePayload } from '../../components/crear-tabla-dinamica-modal/crear-tabla-dinamica-modal.component';
import { WelcomeConsolidadoComponent } from '../../components/welcome-consolidado/welcome-consolidado.component';
import { ConsolidadoTablaTabsComponent } from '../../components/consolidado-tabla-tabs/consolidado-tabla-tabs.component';
import { ConsolidadoTablaViewComponent } from '../../components/consolidado-tabla-view/consolidado-tabla-view.component';

@Component({
  selector: 'app-consolidado-layout',
  standalone: true,
  imports: [
    PageTitleComponent,
    PrimaryButtonComponent,
    IconButtonComponent,
    LoadingStateComponent,
    WelcomeConsolidadoComponent,
    AlertDialogComponent,
    CrearTablaDinamicaModalComponent,
    ConsolidadoTablaTabsComponent,
    ConsolidadoTablaViewComponent,
  ],
  templateUrl: './consolidado-layout.component.html',
  styleUrl: './consolidado-layout.component.scss',
})
export class ConsolidadoLayoutComponent implements OnInit {
  private readonly headerService = inject(HeaderService);
  private readonly toastService = inject(ToastService);
  private readonly consolidadoService = inject(ConsolidadoService);
  private readonly exportService = inject(ExportService);
  readonly selectedProjectService = inject(SelectedProjectService);
  private readonly destroyRef = inject(DestroyRef);

  readonly hasTables = signal(false);
  readonly tables = signal<TablaConsolidada[]>([]);
  readonly isLoading = signal(false);
  readonly isCreating = signal(false);
  readonly isDeleting = signal(false);
  readonly isExporting = signal(false);
  readonly isDeleteDialogOpen = signal(false);
  readonly isCreateModalOpen = signal(false);
  /** Tabla que se está editando en el modal (null = flujo de creación). */
  readonly tablaEnEdicion = signal<TablaConsolidada | null>(null);
  readonly activeTabId = signal<string>('');

  readonly proyectoId = computed(() => this.selectedProjectService.projectId());
  readonly activeTableName = computed(() => this.tables().find((t) => t.id === this.activeTabId())?.nombre ?? '');

  constructor() {
    effect(() => {
      if (this.tables().length > 0 && !this.activeTabId()) {
        this.activeTabId.set(this.tables()[0].id);
      }
    });
  }

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Inicio', route: '/home' },
    { label: 'Consolidado' },
  ];

  ngOnInit(): void {
    this.headerService.set({
      title: 'Consolidado',
      subtitle: 'Vista consolidada para crear y gestionar tablas dinamicas.',
    });

    this.selectedProjectService.selectedProject$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((project) => {
        if (project) {
          this.loadTables();
        } else {
          this.tables.set([]);
          this.hasTables.set(false);
          this.activeTabId.set('');
        }
      });
  }

  loadTables(): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId) return;

    this.isLoading.set(true);

    this.consolidadoService
      .listarTablas(proyectoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.hasTables.set(false);
          this.tables.set([]);
          return EMPTY;
        }),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((response) => {
        this.tables.set(response.tablas);
        this.hasTables.set(response.tablas.length > 0);
      });
  }

  onCreateTable(): void {
    this.tablaEnEdicion.set(null);
    this.isCreateModalOpen.set(true);
  }

  onEditTable(): void {
    const tabla = this.tables().find((t) => t.id === this.activeTabId());
    if (!tabla) return;
    if (!esTablaConsolidadaEditableEnModal(tabla)) {
      this.toastService.warning({
        title: 'Edición no disponible',
        message: 'Solo se pueden editar tablas de agregación creadas con el asistente de filas por categoría.',
      });
      return;
    }
    this.tablaEnEdicion.set(tabla);
    this.isCreateModalOpen.set(true);
  }

  onCreateModalClosed(): void {
    this.isCreateModalOpen.set(false);
    this.tablaEnEdicion.set(null);
  }

  onTabChanged(tablaId: string): void {
    this.activeTabId.set(tablaId);
  }

  onEliminarTabla(tablaId: string): void {
    if (this.isDeleting()) return;
    this.isDeleteDialogOpen.set(true);
  }

  onConfirmEliminar(): void {
    const proyectoId = this.proyectoId();
    const tablaId = this.activeTabId();
    if (!proyectoId || !tablaId) return;

    this.isDeleting.set(true);

    this.consolidadoService
      .eliminarTabla(proyectoId, tablaId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.toastService.error({ title: 'Error al eliminar', message: 'No se pudo eliminar la tabla.' });
          return EMPTY;
        }),
        finalize(() => {
          this.isDeleting.set(false);
          this.isDeleteDialogOpen.set(false);
        }),
      )
      .subscribe(() => {
        this.tables.update((current) => current.filter((t) => t.id !== tablaId));
        this.hasTables.set(this.tables().length > 0);
        if (this.activeTabId() === tablaId) {
          this.activeTabId.set(this.tables().length > 0 ? this.tables()[0].id : '');
        }
        this.toastService.success({ title: 'Tabla eliminada', message: 'La tabla se eliminó correctamente.' });
      });
  }

  onExportarTabla(): void {
    const proyectoId = this.proyectoId();
    const tablaId = this.activeTabId();
    if (!proyectoId || !tablaId || this.isExporting()) return;

    const tabla = this.tables().find((t) => t.id === tablaId);
    this.isExporting.set(true);

    this.consolidadoService
      .obtenerDatos(proyectoId, tablaId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.toastService.error({ title: 'Error al exportar', message: 'No se pudieron obtener los datos.' });
          return EMPTY;
        }),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe((response) => {
        this.exportService.exportToExcel({
          columns: response.headers.map((h) => ({ key: h.key, label: h.label })),
          rows: response.rows,
          filename: tabla?.nombre ?? 'consolidado',
        });
      });
  }

  onCreateModalConfirmed(payload: CreateTablePayload): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId) return;

    this.isCreating.set(true);

    const body = {
      nombre: payload.tableName,
      tipo: payload.tipo,
      columnas: payload.selectedColumns,
      config: payload.config,
      autoCharts: payload.autoCharts,
    };

    const editId = payload.editTablaId;
    const request$ = editId
      ? this.consolidadoService.actualizarTabla(proyectoId, editId, body)
      : this.consolidadoService.crearTabla(proyectoId, body);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.toastService.error({
            title: editId ? 'Error al guardar' : 'Error al crear tabla',
            message: editId
              ? 'No se pudieron guardar los cambios de la tabla.'
              : 'No se pudo crear la tabla consolidada.',
          });
          return EMPTY;
        }),
        finalize(() => this.isCreating.set(false)),
      )
      .subscribe((tabla) => {
        this.isCreateModalOpen.set(false);
        this.tablaEnEdicion.set(null);
        if (editId) {
          this.tables.update((current) => current.map((t) => (t.id === tabla.id ? tabla : t)));
          this.toastService.success({
            title: 'Tabla actualizada',
            message: `Los cambios en "${tabla.nombre}" se guardaron correctamente.`,
          });
        } else {
          this.tables.update((current) => [...current, tabla]);
          this.hasTables.set(true);
          this.toastService.success({
            title: 'Tabla creada',
            message: `La tabla "${tabla.nombre}" se creó correctamente.`,
          });
        }
      });
  }
}
