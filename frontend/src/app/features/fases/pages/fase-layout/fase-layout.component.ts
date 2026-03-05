import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize } from 'rxjs';

import {
  TableComponent,
  TableHeader,
  TableRow,
} from '@shared/components/table/table.component';
import { TableToolbarComponent } from '@shared/components/table-toolbar/table-toolbar.component';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { PageTitleComponent, BreadcrumbItem } from '@shared/components/page-title/page-title.component';
import { LoadingStateComponent } from '@shared/components/loading-state/loading-state.component';
import { HeaderService } from '@shared/services/header.service';
import { ErrorHandlerService } from '@shared/services/error-handler.service';
import { ToastService } from '@shared/services/toast.service';
import { ExportService } from '@shared/services/export.service';
import { SelectedProjectService } from '@core/services/selected-project.service';

import { FasesService } from '../../services/fases.service';
import { FaseType, FASE_CONFIG } from '../../utils/fase.config';
import { BeneficiariosResponse, Header } from '@features/fases/utils';
import { ImportProjectsModalComponent, ExistingHeader } from '@features/proyectos/components';
import { AddFieldModalComponent, AddFieldData } from '@shared/components/add-field-modal/add-field-modal.component';
import { EditarPilaComponent, EditarPilaData } from '@shared/components/editar-pila/editar-pila.component';
import { SelectOption } from '@shared/components/form-select/form-select.component';
import { Process, ProcessTypeOption } from '@features/proyectos/utils/proyecto.interface';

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
  ],
  templateUrl: './fase-layout.component.html',
  styleUrl: './fase-layout.component.scss',
})
export class FaseLayoutComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly headerService = inject(HeaderService);
  private readonly fasesService = inject(FasesService);
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly toast = inject(ToastService);
  private readonly exportService = inject(ExportService);

  // Estado
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  readonly nombreProyecto = signal<string>('');

  // Datos de la tabla
  readonly headers = signal<TableHeader[]>([]);
  readonly rows = signal<TableRow[]>([]);
  readonly filteredRows = signal<TableRow[]>([]);
  
  // Headers originales del backend (para validación de importación)
  private readonly rawHeaders = signal<Header[]>([]);
  
  // Modal de importación
  readonly showImportModal = signal(false);
  
  // Modal de agregar campo
  readonly showAddFieldModal = signal(false);
  
  // Modal de editar en pila
  readonly showEditarPilaModal = signal(false);

  // Paginación
  readonly currentPage = signal(1);
  readonly totalItems = signal(0);
  readonly limit = signal(100);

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
  
  // Headers existentes para el modal de importación
  readonly existingHeaders = computed<ExistingHeader[]>(() => 
    this.rawHeaders().map(h => ({
      fieldName: h.fieldName,
      dataType: h.dataType,
    }))
  );
  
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
  
  // Siguiente número de etapa disponible (debe ser secuencial)
  readonly nextAvailableStage = computed<number>(() => {
    const headers = this.rawHeaders();
    const existingStages = headers
      .filter(h => h.processType === 'ETAPA' && h.stageNumber !== null)
      .map(h => h.stageNumber!);
    
    // Si no hay etapas, la primera disponible es 1
    if (existingStages.length === 0) return 1;
    
    // La siguiente es el máximo + 1
    return Math.max(...existingStages) + 1;
  });
  
  // Opciones de columnas para el modal de editar en pila
  readonly columnOptions = computed<SelectOption[]>(() => {
    return this.rawHeaders().map(h => ({
      value: h.fieldName,
      label: h.fieldName,
    }));
  });
  
  // Referencias a modales para controlar estado de saving
  private readonly addFieldModal = viewChild(AddFieldModalComponent);
  private readonly editarPilaModal = viewChild(EditarPilaComponent);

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

    this.fasesService
      .obtenerBeneficiarios({
        proyectoId,
        fase: this.fase(),
        page: this.currentPage(),
        limit: this.limit(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.errorHandler.handle),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((response) => {
        this.nombreProyecto.set(response.nombreProyecto || '');

        // Guardar headers originales para validación de importación
        this.rawHeaders.set(response.headers || []);
        
        const mappedRows = this.mapRows(response.rows || []);
        const mappedHeaders = this.mapHeaders(response.headers || [], response.rows || []);
        this.headers.set(mappedHeaders);
        this.rows.set(mappedRows);
        this.filteredRows.set(mappedRows);
        this.totalItems.set(response.total || 0);
      });
  }

  private mapHeaders(backendHeaders: Header[], rows: any[]): TableHeader[] {
    return backendHeaders.map((h) => ({
      key: h.fieldName,
      label: h.fieldName,
      width: this.calculateColumnWidth(h.fieldName, rows),
      definesProcess: h.definesProcess,
      processType: h.processType,
      stageNumber: h.stageNumber,
    }));
  }

  private mapRows(backendRows: any[]): TableRow[] {
    return backendRows.map((row) => ({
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
  
  onImportCompleted(): void {
    this.showImportModal.set(false);
    this.toast.success({
      title: 'Beneficiarios agregados',
      message: 'Los beneficiarios se importaron correctamente.',
    });
    // Refrescar la tabla
    this.loadBeneficiarios();
  }
  
  onAddField(): void {
    this.showAddFieldModal.set(true);
  }
  
  onAddFieldModalClosed(): void {
    this.showAddFieldModal.set(false);
  }
  
  onFieldAdded(data: AddFieldData): void {
    this.fasesService
      .agregarCampo(data.proyectoId, {
        fase: data.fase,
        fieldName: data.fieldName,
        dataType: data.dataType,
        defaultValue: data.defaultValue,
        definesProcess: data.definesProcess,
        processType: data.processType,
        stageNumber: data.stageNumber,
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
}
