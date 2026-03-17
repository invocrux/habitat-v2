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
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  ColumnMappingCardComponent,
  ColumnMappingChange,
  FormFieldComponent,
  FormSelectComponent,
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
  DataType,
  Process,
  ProcessTypeOption,
  Step,
} from '../../utils';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize } from 'rxjs';
import { ErrorHandlerService } from '../../../../shared/services';
import { SockectService } from '../../../../core/services/socket.service';

// Store the workbook to avoid re-reading the file
type WorkbookCache = XLSX.WorkBook | null;

/**
 * Interfaz para headers existentes cuando se importa a un proyecto existente
 */
export interface ExistingHeader {
  fieldName: string;
  dataType: string;
}

@Component({
  selector: 'app-import-projects-modal',
  imports: [
    NgIcon,
    NgTemplateOutlet,
    ColumnMappingCardComponent,
    FormFieldComponent,
    FormSelectComponent,
    ProgressOverlayComponent,
    TableComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './import-projects-modal.component.html',
  styleUrl: './import-projects-modal.component.scss',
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
   * Headers existentes del proyecto. Requerido cuando proyectoId tiene valor.
   */
  existingHeaders = input<ExistingHeader[]>([]);
  
  /**
   * Nombre del proyecto existente (para mostrar en UI)
   */
  projectName = input<string>('');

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

  // Column configurations for step 2
  columnConfigs = signal<ColumnConfig[]>([]);
  
  // Validación de columnas (solo cuando hay proyecto existente)
  columnValidationError = signal<string | null>(null);
  missingColumns = signal<string[]>([]);
  extraColumns = signal<string[]>([]);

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
  
  // Pasos visibles según el modo
  readonly steps = computed<Step[]>(() => {
    if (this.isAddToExistingMode()) {
      // Solo paso 1 (seleccionar archivo)
      return [{ number: 1, label: 'Importar' }];
    }
    return this.allSteps;
  });
  
  // Validación de columnas exitosa
  readonly columnsMatch = computed(() => {
    if (!this.isAddToExistingMode()) return true;
    return this.columnValidationError() === null && 
           this.missingColumns().length === 0 && 
           this.extraColumns().length === 0;
  });

  constructor() {
    // Sync sheet selection
    this.sheetControl.valueChanges.subscribe((value) => {
      this.selectedSheet.set(value);
      
      // Si estamos en modo "agregar", validar columnas al cambiar de hoja
      if (this.isAddToExistingMode() && value) {
        this.validateColumnsForExistingProject();
      }
    });

    // Sync project name validity
    this.projectNameControl.statusChanges.subscribe(() => {
      this.isProjectNameValid.set(this.projectNameControl.valid);
    });
  }

  // Computed
  enabledColumnsCount = computed(
    () => this.columnConfigs().filter((c) => c.enabled).length,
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
  allCustomFieldsHaveFase = computed(() =>
    this.columnConfigs()
      .filter((c) => c.enabled && !c.esBasico)
      .every((c) => c.fase !== null),
  );

  canContinue = computed(() => {
    const step = this.currentStep();
    
    // Modo agregar a proyecto existente
    if (this.isAddToExistingMode()) {
      // Debe tener archivo, hoja seleccionada Y columnas validadas correctamente
      return this.selectedFile() !== null && 
             this.selectedSheet() !== '' && 
             this.columnsMatch();
    }
    
    // Modo crear proyecto nuevo
    if (step === 1) {
      // Must have file AND a sheet selected
      return this.selectedFile() !== null && this.selectedSheet() !== '';
    }
    if (step === 2) {
      // Debe haber al menos una columna habilitada, un identificador seleccionado,
      // todos los campos con nombre, y todos los campos personalizados con fase seleccionada
      return this.enabledColumnsCount() > 0 && 
             this.hasIdentifier() && 
             this.allEnabledColumnsHaveName() &&
             this.allCustomFieldsHaveFase();
    }
    if (step === 3) return this.isProjectNameValid();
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
    
    // Modo agregar a proyecto existente: importar directamente
    if (this.isAddToExistingMode()) {
      this.importToExistingProject();
      return;
    }
    
    // Modo crear proyecto nuevo
    if (this.currentStep() < this.steps().length) {
      if (this.currentStep() === 1) {
        this.extractColumnsFromSheet();
      }
      if (this.currentStep() === 2) {
        this.extractPreviewData();
      }
      this.currentStep.update((step) => step + 1);
    } else {
      this.confirmImport();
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
    // Limpiar validación de columnas
    this.columnValidationError.set(null);
    this.missingColumns.set([]);
    this.extraColumns.set([]);
    if (this.fileInput()) {
      this.fileInput()!.nativeElement.value = '';
    }
  }
  
  /**
   * Valida que las columnas del Excel coincidan con las del proyecto existente
   */
  private validateColumnsForExistingProject(): void {
    if (!this.workbook || !this.isAddToExistingMode()) return;
    
    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return;
    
    // Obtener headers del Excel
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    const excelHeaders: string[] = [];
    
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c: col });
      const cell = worksheet[cellAddress];
      const columnName = cell?.v?.toString() || '';
      if (columnName) {
        excelHeaders.push(columnName.toLowerCase().trim());
      }
    }
    
    // Obtener headers del proyecto existente
    const existingFieldNames = this.existingHeaders().map(h => 
      h.fieldName.toLowerCase().trim()
    );
    
    // Encontrar columnas faltantes (están en proyecto pero no en Excel)
    const missing = existingFieldNames.filter(
      field => !excelHeaders.includes(field)
    );
    
    // Encontrar columnas extra (están en Excel pero no en proyecto)
    const extra = excelHeaders.filter(
      header => !existingFieldNames.includes(header)
    );
    
    this.missingColumns.set(missing);
    this.extraColumns.set(extra);
    
    // Generar mensaje de error si hay problemas
    if (missing.length > 0 || extra.length > 0) {
      let errorMsg = 'Las columnas del archivo no coinciden con el proyecto:\n';
      
      if (missing.length > 0) {
        errorMsg += `\n• Columnas faltantes en el archivo: ${missing.join(', ')}`;
      }
      if (extra.length > 0) {
        errorMsg += `\n• Columnas no reconocidas: ${extra.join(', ')}`;
      }
      
      this.columnValidationError.set(errorMsg);
    } else {
      this.columnValidationError.set(null);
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
        esBasico: true,
        fase: null,
      });
    }

    this.columnConfigs.set(columns);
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
    this.columnConfigs.update((configs) =>
      configs.map((config) =>
        config.excelColumn === change.excelColumn
          ? { ...config, ...change.changes }
          : config,
      ),
    );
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
   * No requiere mapeo de columnas, usa directamente los headers del proyecto.
   */
  private importToExistingProject(): void {
    if (!this.workbook || !this.proyectoId()) return;
    
    this.isProcessing.set(true);
    
    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) {
      this.isProcessing.set(false);
      return;
    }
    
    // Obtener todos los datos del Excel
    const allData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      {
        defval: '',
        raw: false,
        dateNF: 'dd/mm/yyyy',
      },
    );
    
    // El payload usa los fieldNames existentes del proyecto
    // El backend hará el match por nombre de campo
    const payload = {
      proyectoId: this.proyectoId(),
      nombre: this.projectName() || 'Proyecto', // No se usa en update, pero requerido por DTO
      columnMappings: this.existingHeaders().map((h) => ({
        excelColumn: h.fieldName, // En modo agregar, excelColumn = fieldName
        fieldName: h.fieldName,
        dataType: (h.dataType as string) === 'TEXTO' ? DataType.TEXTO :
                  (h.dataType as string) === 'NUMERO' ? DataType.NUMERO :
                  (h.dataType as string) === 'FECHA' ? DataType.FECHA :
                  (h.dataType as string) === 'BOOLEAN' ? DataType.BOOLEAN : DataType.TEXTO,
        definesProcess: false,
        processType: null as Process | null,
        stageNumber: null as number | null,
        esBasico: true,
      })),
      data: allData,
    };
    
    this.service
      .importarExcel(payload)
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
   * Build the full import payload with ALL rows from the Excel
   * This is what would be sent to the backend
   */
  private buildImportPayload(): Record<string, unknown>[] {
    if (!this.workbook) return [];

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return [];

    // Get ALL data from the sheet
    const allData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      {
        defval: '',
        raw: false,
        dateNF: 'dd/mm/yyyy',
      },
    );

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
