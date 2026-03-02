import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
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
import { SelectedProjectService } from '@core/services/selected-project.service';

import { FasesService } from '../../services/fases.service';
import { FaseType, FASE_CONFIG } from '../../utils/fase.config';
import { BeneficiariosResponse, Header } from '@features/fases/utils';
import { ImportProjectsModalComponent, ExistingHeader } from '@features/proyectos/components';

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

  private mapHeaders(backendHeaders: any[], rows: any[]): TableHeader[] {
    return backendHeaders.map((h) => ({
      key: h.fieldName,
      label: h.fieldName,
      width: h.width || this.calculateColumnWidth(h.fieldName, rows),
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
    // TODO: Implementar exportación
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
}
