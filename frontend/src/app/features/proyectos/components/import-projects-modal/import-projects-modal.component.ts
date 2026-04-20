import {
  Component,
  output,
  signal,
  computed,
  ElementRef,
  viewChild,
  inject,
  DestroyRef,
  input,
  effect,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  lucideChevronRight,
  lucideClipboardList,
  lucideFileSpreadsheet,
  lucideUpload,
  lucideX,
} from '@ng-icons/lucide';
import {
  ColumnMappingCardComponent,
  ColumnMappingChange,
  FormFieldComponent,
  FormSelectComponent,
  LoadingStateComponent,
  ProgressOverlayComponent,
  TableComponent,
  TableHeader,
  TableRow,
} from '../../../../shared/components';
import * as XLSX from 'xlsx';
import { ProyectoService } from '../../services/proyecto.service';
import { ImportarProyectoMapper } from '../../utils/importar-proyecto.mapper';
import {
  ColumnConfig,
  ColumnaProyectoExistente,
  DataType,
  DuplicateCheckResult,
  EstadoProyecto,
  Process,
  ProcessTypeOption,
  Step,
} from '../../utils';
import { FaseType } from '../../../fases/utils/fase.config';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize } from 'rxjs';
import { ErrorHandlerService } from '../../../../shared/services';
import { SockectService } from '../../../../core/services/socket.service';
import { alertCardAnimation } from '../../../../shared/animations';

// Store the workbook to avoid re-reading the file
type WorkbookCache = XLSX.WorkBook | null;

@Component({
  selector: 'app-import-projects-modal',
  imports: [
    NgIcon,
    NgTemplateOutlet,
    ColumnMappingCardComponent,
    FormFieldComponent,
    FormSelectComponent,
    LoadingStateComponent,
    ProgressOverlayComponent,
    TableComponent,
    ReactiveFormsModule,
  ],
  viewProviders: [
    provideIcons({
      lucideX,
      lucideChevronRight,
      lucideUpload,
      lucideFileSpreadsheet,
      lucideClipboardList,
    }),
  ],
  templateUrl: './import-projects-modal.component.html',
  styleUrl: './import-projects-modal.component.scss',
  animations: [alertCardAnimation],
})
export class ImportProjectsModalComponent {
  // Service
  private readonly service = inject(ProyectoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly handleError = inject(ErrorHandlerService);
  readonly socket = inject(SockectService);

  // Inputs (para modo "agregar a proyecto existente")
  /**
   * ID del proyecto existente. Si viene, estamos en modo "agregar beneficiarios"
   */
  proyectoId = input<string | null>(null);
  
  /**
   * Nombre del proyecto existente (para mostrar en UI)
   */
  projectName = input<string>('');

  /**
   * Fase actual del proyecto (usada como valor por defecto en el selector de fase).
   * Pasada desde fase-layout para pre-seleccionar la fase correcta.
   */
  fase = input<FaseType | null>(null);

  // Outputs
  closed = output<void>();
  imported = output<void>();

  // Refs
  fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  // State
  currentStep = signal<number>(1);
  selectedFile = signal<File | null>(null);
  sheets = signal<{ value: string; label: string }[]>([]);
  selectedSheet = signal<string>('');

  // Form Controls
  sheetControl = new FormControl('', { nonNullable: true });
  projectNameControl = new FormControl('', Validators.required);
  isProjectNameValid = signal<boolean>(false);

  isDragOver = signal<boolean>(false);
  isProcessing = signal<boolean>(false);

  // Duplicate check state (solo modo agregar existente)
  isCheckingDuplicates = signal<boolean>(false);
  duplicateCheckResult = signal<DuplicateCheckResult | null>(null);
  showDuplicateWarning = signal<boolean>(false);
  identifierFieldName = signal<string | null>(null);
  isLoadingExistingColumns = signal<boolean>(false);
  private excludedDuplicateValues = signal<Set<string>>(new Set());

  // Column configurations for step 2
  columnConfigs = signal<ColumnConfig[]>([]);
  existingColumns = signal<ColumnaProyectoExistente[]>([]);

  // Switches globales para paso 2 (inician apagados)
  showIdentifierOption = signal<boolean>(false);
  showProcessOption = signal<boolean>(false);
  showFaseOption = signal<boolean>(false);

  // Preview data for step 3
  previewData = signal<Record<string, unknown>[]>([]);
  totalRecords = signal<number>(0);

  // Cached workbook to avoid re-reading
  private workbook: WorkbookCache = null;

  // Steps configuration (dinámico según el modo)
  readonly allSteps: Step[] = [
    { number: 1, label: 'Seleccionar' },
    { number: 2, label: 'Mapear Columnas' },
    { number: 3, label: 'Confirmar' },
  ];

  // Modo de importación
  readonly isAddToExistingMode = computed(() => !!this.proyectoId());
  
  // Pasos visibles: siempre 3 pasos en ambos modos
  readonly steps = computed<Step[]>(() => this.allSteps);
  

  constructor() {
    // Sync sheet selection
    this.sheetControl.valueChanges.subscribe((value) => {
      this.selectedSheet.set(value);
      this.resetDuplicateState();
    });

    // Sync project name validity
    this.projectNameControl.statusChanges.subscribe(() => {
      this.isProjectNameValid.set(this.projectNameControl.valid);
    });
    
    // Activar opciones de UI según el modo
    // Se ejecuta después de que los inputs estén disponibles
    effect(() => {
      if (!this.isAddToExistingMode()) {
        // Modo crear nuevo: identificador obligatorio
        this.showIdentifierOption.set(true);
      } else {
        // Modo agregar existente: fase siempre visible (todas las columnas nuevas son esBasico: false)
        this.showFaseOption.set(true);
      }
    });
  }

  // Computed
  enabledColumnsCount = computed(
    () => this.columnConfigs().filter((c) => c.enabled).length,
  );

  lockedColumnsCount = computed(
    () => this.columnConfigs().filter((c) => c.locked).length,
  );

  totalColumnsCount = computed(() => this.columnConfigs().length);

  // Verificar si hay un identificador seleccionado
  hasIdentifier = computed(() =>
    this.columnConfigs().some((c) => c.enabled && c.esIdentificador),
  );

  // Verificar que todas las columnas habilitadas tengan nombre
  allEnabledColumnsHaveName = computed(() =>
    this.columnConfigs()
      .filter((c) => c.enabled)
      .every((c) => c.fieldName?.trim() !== ''),
  );

  // Verificar que todas las columnas con esBasico=false tengan fase seleccionada
  // Las columnas locked (ya existentes en el proyecto) se excluyen: no pueden editarse
  allCustomFieldsHaveFase = computed(() =>
    this.columnConfigs()
      .filter((c) => c.enabled && !c.esBasico && !c.locked)
      .every((c) => c.fase !== null),
  );

  canContinue = computed(() => {
    const step = this.currentStep();

    // Paso 1: archivo y hoja seleccionados (ambos modos)
    if (step === 1) {
      if (this.isCheckingDuplicates() || this.showDuplicateWarning()) return false;
      return this.selectedFile() !== null && this.selectedSheet() !== '';
    }
    
    // Paso 2: validación de columnas
    if (step === 2) {
      if (this.isAddToExistingMode() && this.isLoadingExistingColumns()) {
        return false;
      }

      const basicValidation = this.enabledColumnsCount() > 0 && 
                              this.allEnabledColumnsHaveName() &&
                              this.allCustomFieldsHaveFase();
      
      // Solo requiere identificador en modo crear nuevo
      if (!this.isAddToExistingMode()) {
        return basicValidation && this.hasIdentifier();
      }
      return basicValidation;
    }
    
    // Paso 3: nombre del proyecto (solo en modo crear nuevo)
    if (step === 3) {
      if (this.isAddToExistingMode()) {
        return true; // No requiere nombre, el proyecto ya existe
      }
      return this.isProjectNameValid();
    }
    
    return true;
  });

  isLastStep = computed(() => this.currentStep() === this.steps().length);

  // Get only enabled columns for step 3
  enabledColumns = computed(() =>
    this.columnConfigs().filter((c) => c.enabled),
  );

  // Percentage of mapped fields
  mappedFieldsPercentage = computed(() => {
    const total = this.totalColumnsCount();
    if (total === 0) return 0;
    return Math.round((this.enabledColumnsCount() / total) * 100);
  });

  // Table headers for preview (step 3)
  previewHeaders = computed<TableHeader[]>(() =>
    this.enabledColumns().map((col) => ({
      key: col.excelColumn,
      label: col.fieldName,
    })),
  );

  // Table rows for preview (step 3)
  previewRows = computed<TableRow[]>(() => this.previewData());

  // --- Process Flow Validation ---

  // Check if "INICIO" is already assigned
  hasInicio = computed(() =>
    this.columnConfigs().some(
      (c) => c.definesProcess && c.processType === Process.INICIO,
    ),
  );

  // Check if "FIN" is already assigned
  hasFin = computed(() =>
    this.columnConfigs().some(
      (c) => c.definesProcess && c.processType === Process.FIN,
    ),
  );
  
  /**
   * Verifica si otra columna (distinta a la dada) ya tiene esIdentificador = true
   */
  hasOtherIdentifier(excelColumn: string): boolean {
    return this.columnConfigs().some(
      (c) => c.excelColumn !== excelColumn && c.enabled && c.esIdentificador
    );
  }

  // Get all used stage numbers
  usedStageNumbers = computed(() =>
    this.columnConfigs()
      .filter(
        (c) =>
          c.definesProcess &&
          c.processType === Process.ETAPA &&
          c.stageNumber !== null,
      )
      .map((c) => c.stageNumber as number)
      .sort((a, b) => a - b),
  );

  // Get next valid stage number
  nextValidStageNumber = computed(() => {
    const used = this.usedStageNumbers();
    if (used.length === 0) return 1;
    // Find the first gap or return max + 1
    for (let i = 1; i <= used.length + 1; i++) {
      if (!used.includes(i)) return i;
    }
    return used.length + 1;
  });

  // Get available process type options for a given column
  getProcessTypeOptions(excelColumn: string): ProcessTypeOption[] {
    const configs = this.columnConfigs();
    const currentConfig = configs.find((c) => c.excelColumn === excelColumn);

    const hasInicioOther = configs.some(
      (c) =>
        c.excelColumn !== excelColumn &&
        c.definesProcess &&
        c.processType === Process.INICIO,
    );

    const hasFinOther = configs.some(
      (c) =>
        c.excelColumn !== excelColumn &&
        c.definesProcess &&
        c.processType === Process.FIN,
    );

    const hasInicio = this.hasInicio();

    return [
      {
        value: Process.INICIO,
        label: 'Inicio',
        disabled: hasInicioOther,
      },
      {
        value: Process.FIN,
        label: 'Fin',
        disabled:
          hasFinOther ||
          (!hasInicio && currentConfig?.processType !== Process.INICIO),
      },
      {
        value: Process.ETAPA,
        label: '# Etapa',
        disabled: !hasInicio && currentConfig?.processType !== Process.INICIO,
      },
    ];
  }

  // Check if a stage number is valid for a given column
  isStageNumberValid(excelColumn: string, stageNumber: number): boolean {
    if (stageNumber < 1) return false;

    const usedByOthers = this.columnConfigs()
      .filter(
        (c) => c.excelColumn !== excelColumn && c.processType === Process.ETAPA,
      )
      .map((c) => c.stageNumber);

    // Check if number is already used
    if (usedByOthers.includes(stageNumber)) return false;

    // Check sequential rule: stage N requires stage N-1 (or N=1 requires inicio)
    if (stageNumber === 1) return this.hasInicio();

    const allStages = [...usedByOthers, stageNumber].sort(
      (a, b) => (a ?? 0) - (b ?? 0),
    );
    const currentConfig = this.columnConfigs().find(
      (c) => c.excelColumn === excelColumn,
    );

    // Include current stage if editing
    const stages = currentConfig?.stageNumber
      ? allStages
      : [
          ...(usedByOthers.filter((n) => n !== null) as number[]),
          stageNumber,
        ].sort((a, b) => a - b);

    // Verify sequence is valid (1, 2, 3, ... with no gaps before stageNumber)
    for (let i = 1; i < stageNumber; i++) {
      if (!stages.includes(i) && !usedByOthers.includes(i)) {
        // Check if current column had this stage before
        if (currentConfig?.stageNumber !== i) return false;
      }
    }

    return true;
  }

  // Get available stage numbers for a column
  getAvailableStageNumbers(excelColumn: string): number[] {
    const used = this.columnConfigs()
      .filter(
        (c) =>
          c.excelColumn !== excelColumn &&
          c.processType === Process.ETAPA &&
          c.stageNumber !== null,
      )
      .map((c) => c.stageNumber as number);

    const maxUsed = used.length > 0 ? Math.max(...used) : 0;
    const available: number[] = [];

    // Can use numbers 1 to maxUsed+1, excluding already used
    for (let i = 1; i <= maxUsed + 1; i++) {
      if (!used.includes(i)) {
        available.push(i);
      }
    }

    // If no stages yet, only 1 is available (and requires inicio)
    if (available.length === 0 && this.hasInicio()) {
      available.push(1);
    }

    return available;
  }

  // --- Step Navigation ---
  nextStep(): void {
    this.socket.resetProgress();

    // Ambos modos siguen el flujo de 3 pasos
    if (this.currentStep() < this.steps().length) {
      if (this.currentStep() === 1) {
        // En modo agregar existente, verificar duplicados antes de avanzar
        if (this.isAddToExistingMode()) {
          this.checkForDuplicates();
          return;
        }
        this.extractColumnsFromSheet();
      }
      if (this.currentStep() === 2) {
        this.extractPreviewData();
      }
      this.currentStep.update((step) => step + 1);
    } else {
      // Último paso: importar según el modo
      if (this.isAddToExistingMode()) {
        this.importToExistingProject();
      } else {
        this.confirmImport();
      }
    }
  }

  previousStep(): void {
    if (this.currentStep() > 1) {
      this.currentStep.update((step) => step - 1);
    }
  }

  // --- File Handling ---
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.handleFile(files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  triggerFileInput(): void {
    this.fileInput()?.nativeElement.click();
  }

  private handleFile(file: File): void {
    const validExtensions = ['.xlsx', '.csv'];
    const nameWithoutExtension = file.name.replace(/\.(xlsx|csv)$/i, '');
    const extension = file.name
      .substring(file.name.lastIndexOf('.'))
      .toLowerCase();
    this.projectNameControl.setValue(nameWithoutExtension);
    if (validExtensions.includes(extension)) {
      this.selectedFile.set(file);
      this.analyzeFileStructure(file); // New: Analyze sheets
    } else {
      console.error('Formato de archivo no valido');
    }
  }

  removeFile(): void {
    this.selectedFile.set(null);
    this.sheets.set([]);
    this.selectedSheet.set('');
    this.sheetControl.setValue('');
    this.columnConfigs.set([]);
    this.workbook = null;
    this.resetDuplicateState();
    if (this.fileInput()) {
      this.fileInput()!.nativeElement.value = '';
    }
  }

  // --- File Analysis (Sheets) ---
  private analyzeFileStructure(file: File): void {
    const reader = new FileReader();

    reader.onload = (e: ProgressEvent<FileReader>) => {
      try {
        const data = e.target?.result;
        this.workbook = XLSX.read(data, {
          type: 'array',
          cellDates: true, // Parse dates as JS Date objects instead of serial numbers
        });

        // Extract sheet names from the workbook
        const sheetNames = this.workbook.SheetNames;
        const sheets = sheetNames.map((name) => ({
          value: name,
          label: name,
        }));

        this.sheets.set(sheets);

        // Auto-select first sheet
        if (sheets.length > 0) {
          this.sheetControl.setValue(sheets[0].value);
        }
      } catch (error) {
        console.error('Error reading file:', error);
        this.sheets.set([]);
      }
    };

    reader.onerror = () => {
      console.error('Error reading file');
      this.sheets.set([]);
    };

    reader.readAsArrayBuffer(file);
  }

  // --- Column Mapping ---
  private extractColumnsFromSheet(): void {
    if (!this.workbook) {
      console.error('No workbook loaded');
      return;
    }

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];

    if (!worksheet) {
      console.error('Sheet not found:', sheetName);
      return;
    }

    // Get the range of the sheet
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');

    // Extract column headers from the first row
    const columns: ColumnConfig[] = [];

    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c: col });
      const cell = worksheet[cellAddress];

      // Get the column header (or use column letter if empty)
      const columnName = cell?.v?.toString() || XLSX.utils.encode_col(col);

      // Try to infer data type from the second row
      const dataType = this.inferDataType(worksheet, col, range.s.r + 1);

      // Humanize column name as suggestion
      const humanizedName = this.humanizeColumnName(columnName);

      columns.push({
        excelColumn: columnName,
        fieldName: humanizedName,
        dataType,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        enabled: true,
        esBasico: !this.isAddToExistingMode(),
        // En modo "agregar existente", pre-seleccionar la fase actual del proyecto
        // para que el usuario no tenga que seleccionarla manualmente en cada columna.
        fase: this.isAddToExistingMode() ? this.mapBackendFaseToUI(this.fase()) : null,
        locked: false,
      });
    }

    this.columnConfigs.set(columns);
  }

  private normalizeColumnName(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  private mapBackendDataTypeToUI(dataType: string): DataType {
    switch ((dataType || '').toUpperCase()) {
      case DataType.NUMERO:
        return DataType.NUMERO;
      case DataType.FECHA:
        return DataType.FECHA;
      case DataType.BOOLEAN:
        return DataType.BOOLEAN;
      default:
        return DataType.TEXTO;
    }
  }

  private mapBackendFaseToUI(fase: string | null): EstadoProyecto | null {
    if (!fase) return null;

    const upper = fase.toUpperCase();
    if (upper === 'FORMULACION') return 'FORMULACION';
    if (upper === 'EJECUCION') return 'EJECUCION';
    if (upper === 'FACTURACION') return 'FACTURACION';
    // En backend histórico puede venir RECHAZADO; en front se representa como TERMINADO.
    if (upper === 'RECHAZADO' || upper === 'TERMINADO') return 'TERMINADO';

    return null;
  }

  private lockExistingColumnsIfNeeded(): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId || !this.isAddToExistingMode()) return;

    this.isLoadingExistingColumns.set(true);

    this.service
      .obtenerColumnasProyecto(proyectoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isLoadingExistingColumns.set(false)),
      )
      .subscribe((response) => {
        this.existingColumns.set(response.columns || []);

        const existingByName = new Map(
          (response.columns || []).map((col) => [
            this.normalizeColumnName(col.fieldName),
            col,
          ]),
        );

        this.columnConfigs.update((configs) =>
          configs.map((config) => {
            const byFieldName = existingByName.get(
              this.normalizeColumnName(config.fieldName),
            );
            const byExcelName = existingByName.get(
              this.normalizeColumnName(config.excelColumn),
            );
            const match = byFieldName ?? byExcelName;

            if (!match) return config;

            return {
              ...config,
              enabled: true,
              locked: true,
              lockReason:
                'Columna existente en el proyecto. Se importará sin editar ni desactivar.',
              // Respetar metadata existente para evitar sobrescrituras de tipo o configuración.
              fieldName: match.fieldName,
              dataType: this.mapBackendDataTypeToUI(match.dataType),
              esIdentificador: !!match.esIdentificador,
              definesProcess: !!match.definesProcess,
              processType: (match.processType as Process | null) ?? null,
              stageNumber: match.stageNumber,
              esBasico: match.esBasico,
              fase: this.mapBackendFaseToUI(match.fase),
            };
          }),
        );
      });
  }

  /**
   * Humanize column name: NOMBRE_PROYECTO -> Nombre Proyecto
   */
  private humanizeColumnName(columnName: string): string {
    return (
      columnName
        // Replace underscores and hyphens with spaces
        .replace(/[_-]/g, ' ')
        // Insert space before uppercase letters (for camelCase)
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        // Capitalize first letter of each word, lowercase the rest
        .split(' ')
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
        )
        .join(' ')
        .trim()
    );
  }

  /**
   * Infer data type from sample cell value
   */
  private inferDataType(
    worksheet: XLSX.WorkSheet,
    col: number,
    row: number,
  ): DataType {
    const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
    const cell = worksheet[cellAddress];

    if (!cell) return DataType.TEXTO;

    // Check cell type
    switch (cell.t) {
      case 'n': // number
        // Check if it's a date (Excel stores dates as numbers)
        if (cell.w && /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(cell.w)) {
          return DataType.FECHA;
        }
        return DataType.NUMERO;
      case 'd': // date
        return DataType.FECHA;
      case 'b': // boolean
        return DataType.BOOLEAN;
      default:
        // Check if text looks like a date
        const value = cell.v?.toString() || '';
        if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(value)) {
          return DataType.FECHA;
        }
        // Check if text looks like a number
        if (/^-?\d+([.,]\d+)?$/.test(value.replace(/\s/g, ''))) {
          return DataType.NUMERO;
        }
        return DataType.TEXTO;
    }
  }

  onColumnMappingChange(change: ColumnMappingChange): void {
    if (this.isLoadingExistingColumns()) return;

    this.columnConfigs.update((configs) =>
      configs.map((config) =>
        config.excelColumn === change.excelColumn
          ? config.locked
            ? config
            : { ...config, ...change.changes }
          : config,
      ),
    );
  }

  private proceedToStep2(): void {
    this.extractColumnsFromSheet();
    if (this.isAddToExistingMode()) {
      this.lockExistingColumnsIfNeeded();
    }
    this.currentStep.update((step) => step + 1);
  }

  private resetDuplicateState(): void {
    this.isCheckingDuplicates.set(false);
    this.duplicateCheckResult.set(null);
    this.showDuplicateWarning.set(false);
    this.identifierFieldName.set(null);
    this.isLoadingExistingColumns.set(false);
    this.excludedDuplicateValues.set(new Set());
    this.existingColumns.set([]);
  }

  /**
   * Extract preview data from the Excel sheet for step 3
   */
  private extractPreviewData(): void {
    if (!this.workbook) return;

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return;

    // Convert sheet to JSON (with headers)
    const allData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      {
        defval: '', // Default value for empty cells
        raw: false, // Use formatted strings instead of raw values (fixes dates)
        dateNF: 'dd/mm/yyyy', // Date format
      },
    );

    // Set total record count
    this.totalRecords.set(allData.length);

    // Get only first 4 rows for preview
    const previewRows = allData.slice(0, 4);

    // Filter to only include enabled columns
    const enabledCols = this.enabledColumns().map((c) => c.excelColumn);
    const filteredPreview = previewRows.map((row) => {
      const filteredRow: Record<string, unknown> = {};
      for (const col of enabledCols) {
        filteredRow[col] = row[col];
      }
      return filteredRow;
    });

    this.previewData.set(filteredPreview);
  }

  // --- Import ---
  
  /**
   * Importar beneficiarios a un proyecto existente.
   * Ahora usa el mapeo de columnas del paso 2 (igual que crear nuevo).
   */
  private importToExistingProject(): void {
    if (!this.workbook || !this.proyectoId()) return;
    
    this.isProcessing.set(true);
    
    // Usar el mismo payload builder que confirmImport
    const importPayload = this.buildImportPayload();
    
    this.service
      .importarExcel(
        ImportarProyectoMapper.handle({
          proyectoId: this.proyectoId(),
          nombre: this.projectName() || 'Proyecto',
          headers: this.enabledColumns().filter(c => !c.locked),
          data: importPayload,
        }),
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isProcessing.set(false)),
      )
      .subscribe(() => {
        this.imported.emit();
      });
  }
  
  /**
   * Crear un proyecto nuevo con todos los pasos completados.
   */
  confirmImport(): void {
    if (this.projectNameControl.invalid) {
    }
    this.isProcessing.set(true);
    const importPayload = this.buildImportPayload();
    this.service
      .importarExcel(
        ImportarProyectoMapper.handle({
          nombre: this.projectNameControl.getRawValue(),
          headers: this.enabledColumns(),
          data: importPayload,
        }),
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isProcessing.set(false)),
      )
      .subscribe(() => {
        this.imported.emit();
      });
  }

  /**
   * Build the full import payload with ALL rows from the Excel.
   * Filters out duplicate rows if the user chose "importar sin duplicados".
   */
  private buildImportPayload(): Record<string, unknown>[] {
    if (!this.workbook) return [];

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return [];

    // Get ALL data from the sheet
    let allData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      {
        defval: '',
        raw: false,
        dateNF: 'dd/mm/yyyy',
      },
    );

    // Filter out duplicates if user chose to exclude them
    const excluded = this.excludedDuplicateValues();
    const idFieldName = this.identifierFieldName();
    if (excluded.size > 0 && idFieldName) {
      // Find the Excel column that matches the identifier field
      const excelCol = this.findIdentifierExcelColumn(idFieldName);
      if (excelCol) {
        allData = allData.filter((row) => {
          const val = String(row[excelCol] ?? '').toLowerCase().trim();
          return !excluded.has(val);
        });
      }
    }

    // Get enabled column mappings
    const columnMappings = this.enabledColumns();

    // Transform each row: rename columns from Excel names to field names
    return allData.map((row, index) => {
      const transformedRow: Record<string, unknown> = {
        _rowIndex: index + 1, // Original row number (1-indexed, excluding header)
      };

      for (const mapping of columnMappings) {
        // Use the fieldName as the key, value from excelColumn
        transformedRow[mapping.fieldName] = row[mapping.excelColumn] ?? null;
      }

      return transformedRow;
    });
  }

  // --- Duplicate Checking (modo agregar existente) ---

  private checkForDuplicates(): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId) return;

    this.isCheckingDuplicates.set(true);

    this.service
      .obtenerValoresIdentificador(proyectoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          // On error, skip validation and continue
          this.isCheckingDuplicates.set(false);
          this.proceedToStep2();
          return this.handleError.handle(err);
        }),
        finalize(() => this.isCheckingDuplicates.set(false)),
      )
      .subscribe((response) => {
        this.identifierFieldName.set(response.identifierFieldName);

        if (!response.identifierFieldName || response.values.length === 0) {
          this.proceedToStep2();
          return;
        }

        // Find matching column in Excel
        const excelCol = this.findIdentifierExcelColumn(response.identifierFieldName);
        if (!excelCol) {
          // No matching column found, skip validation
          this.proceedToStep2();
          return;
        }

        // Get Excel values from the identifier column
        const excelValues = this.getExcelColumnValues(excelCol);
        const existingSet = new Set(response.values);

        const duplicates: string[] = [];
        const newRecords: string[] = [];

        for (const val of excelValues) {
          if (existingSet.has(val)) {
            duplicates.push(val);
          } else {
            newRecords.push(val);
          }
        }

        if (duplicates.length === 0) {
          this.proceedToStep2();
          return;
        }

        // Show duplicate warning
        this.duplicateCheckResult.set({
          duplicates,
          newRecords,
          totalExcel: excelValues.length,
        });
        this.showDuplicateWarning.set(true);
      });
  }

  private findIdentifierExcelColumn(identifierFieldName: string): string | null {
    if (!this.workbook) return null;

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return null;

    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    const normalizedId = identifierFieldName.toLowerCase().trim();

    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c: col });
      const cell = worksheet[cellAddress];
      const columnName = cell?.v?.toString() || '';
      if (columnName.toLowerCase().trim() === normalizedId) {
        return columnName;
      }
    }
    return null;
  }

  private getExcelColumnValues(excelColumn: string): string[] {
    if (!this.workbook) return [];

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return [];

    const allData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      { defval: '', raw: false, dateNF: 'dd/mm/yyyy' },
    );

    return allData
      .map((row) => String(row[excelColumn] ?? '').toLowerCase().trim())
      .filter((v) => v !== '');
  }

  importWithoutDuplicates(): void {
    const result = this.duplicateCheckResult();
    if (result) {
      this.excludedDuplicateValues.set(new Set(result.duplicates));
    }
    this.showDuplicateWarning.set(false);
    this.proceedToStep2();
  }

  cancelDuplicateImport(): void {
    this.showDuplicateWarning.set(false);
    this.duplicateCheckResult.set(null);
  }


  // --- Modal Actions ---
  cancel(): void {
    this.closed.emit();
  }

  // --- Helpers ---
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getStepClasses(stepNumber: number): string {
    if (stepNumber < this.currentStep()) {
      return 'bg-emerald-500 text-white'; // Completed - GREEN
    }
    if (stepNumber === this.currentStep()) {
      return 'bg-primary-500 text-white'; // Active - ORANGE
    }
    return 'bg-gray-200 text-gray-500'; // Pending - GRAY
  }

  getLabelClasses(stepNumber: number): string {
    if (stepNumber < this.currentStep()) {
      return 'text-emerald-500 font-semibold'; // Completed - GREEN
    }
    if (stepNumber === this.currentStep()) {
      return 'text-primary-500 font-semibold'; // Active - ORANGE
    }
    return 'text-gray-400'; // Pending
  }

  isStepCompleted(stepNumber: number): boolean {
    return stepNumber < this.currentStep();
  }
}
