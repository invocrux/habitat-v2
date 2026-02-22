import {
  Component,
  output,
  signal,
  computed,
  ElementRef,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  ColumnMappingCardComponent,
  ColumnMappingChange,
  FormSelectComponent,
} from '../../../../shared/components';
import * as XLSX from 'xlsx';

interface Step {
  number: number;
  label: string;
}

export type ProcessType = 'inicio' | 'fin' | 'etapa' | null;

export interface ColumnConfig {
  excelColumn: string;
  fieldName: string;
  dataType: string;
  definesProcess: boolean;
  processType: ProcessType;
  stageNumber: number | null;
  enabled: boolean;
}

export interface ProcessTypeOption {
  value: string;
  label: string;
  disabled: boolean;
}

// Store the workbook to avoid re-reading the file
type WorkbookCache = XLSX.WorkBook | null;

@Component({
  selector: 'app-import-projects-modal',
  imports: [
    NgIcon,
    NgTemplateOutlet,
    ColumnMappingCardComponent,
    FormSelectComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './import-projects-modal.component.html',
  styleUrl: './import-projects-modal.component.scss',
})
export class ImportProjectsModalComponent {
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
  
  // Sheet Control for the select component
  sheetControl = new FormControl('', { nonNullable: true });

  isDragOver = signal<boolean>(false);
  isProcessing = signal<boolean>(false);

  // Column configurations for step 2
  columnConfigs = signal<ColumnConfig[]>([]);

  // Cached workbook to avoid re-reading
  private workbook: WorkbookCache = null;

  // Steps configuration
  readonly steps: Step[] = [
    { number: 1, label: 'Seleccionar' },
    { number: 2, label: 'Mapear Columnas' },
    { number: 3, label: 'Confirmar' },
  ];

  constructor() {
    // Sync sheet selection
    this.sheetControl.valueChanges.subscribe((value) => {
      this.selectedSheet.set(value);
    });
  }

  // Computed
  enabledColumnsCount = computed(
    () => this.columnConfigs().filter((c) => c.enabled).length
  );

  totalColumnsCount = computed(() => this.columnConfigs().length);

  canContinue = computed(() => {
    const step = this.currentStep();
    if (step === 1) {
      // Must have file AND a sheet selected
      return this.selectedFile() !== null && this.selectedSheet() !== '';
    }
    if (step === 2) return this.enabledColumnsCount() > 0;
    return true;
  });

  isLastStep = computed(() => this.currentStep() === this.steps.length);

  // Get only enabled columns for step 3
  enabledColumns = computed(() =>
    this.columnConfigs().filter((c) => c.enabled)
  );

  // --- Process Flow Validation ---
  
  // Check if "inicio" is already assigned
  hasInicio = computed(() =>
    this.columnConfigs().some((c) => c.definesProcess && c.processType === 'inicio')
  );

  // Check if "fin" is already assigned
  hasFin = computed(() =>
    this.columnConfigs().some((c) => c.definesProcess && c.processType === 'fin')
  );

  // Get all used stage numbers
  usedStageNumbers = computed(() =>
    this.columnConfigs()
      .filter((c) => c.definesProcess && c.processType === 'etapa' && c.stageNumber !== null)
      .map((c) => c.stageNumber as number)
      .sort((a, b) => a - b)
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
      (c) => c.excelColumn !== excelColumn && c.definesProcess && c.processType === 'inicio'
    );
    
    const hasFinOther = configs.some(
      (c) => c.excelColumn !== excelColumn && c.definesProcess && c.processType === 'fin'
    );

    const hasInicio = this.hasInicio();

    return [
      { 
        value: 'inicio', 
        label: 'Inicio', 
        disabled: hasInicioOther 
      },
      { 
        value: 'fin', 
        label: 'Fin', 
        disabled: hasFinOther || (!hasInicio && currentConfig?.processType !== 'inicio')
      },
      { 
        value: 'etapa', 
        label: '# Etapa', 
        disabled: !hasInicio && currentConfig?.processType !== 'inicio'
      },
    ];
  }

  // Check if a stage number is valid for a given column
  isStageNumberValid(excelColumn: string, stageNumber: number): boolean {
    if (stageNumber < 1) return false;
    
    const usedByOthers = this.columnConfigs()
      .filter((c) => c.excelColumn !== excelColumn && c.processType === 'etapa')
      .map((c) => c.stageNumber);
    
    // Check if number is already used
    if (usedByOthers.includes(stageNumber)) return false;
    
    // Check sequential rule: stage N requires stage N-1 (or N=1 requires inicio)
    if (stageNumber === 1) return this.hasInicio();
    
    const allStages = [...usedByOthers, stageNumber].sort((a, b) => (a ?? 0) - (b ?? 0));
    const currentConfig = this.columnConfigs().find((c) => c.excelColumn === excelColumn);
    
    // Include current stage if editing
    const stages = currentConfig?.stageNumber 
      ? allStages 
      : [...usedByOthers.filter(n => n !== null) as number[], stageNumber].sort((a, b) => a - b);
    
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
      .filter((c) => c.excelColumn !== excelColumn && c.processType === 'etapa' && c.stageNumber !== null)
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
    if (this.currentStep() < this.steps.length) {
      if (this.currentStep() === 1) {
        this.extractColumnsFromSheet();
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
    const extension = file.name
      .substring(file.name.lastIndexOf('.'))
      .toLowerCase();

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
        this.workbook = XLSX.read(data, { type: 'array' });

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
        definesProcess: false,
        processType: null,
        stageNumber: null,
        enabled: true,
      });
    }

    this.columnConfigs.set(columns);
  }

  /**
   * Humanize column name: NOMBRE_PROYECTO -> Nombre Proyecto
   */
  private humanizeColumnName(columnName: string): string {
    return columnName
      // Replace underscores and hyphens with spaces
      .replace(/[_-]/g, ' ')
      // Insert space before uppercase letters (for camelCase)
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      // Capitalize first letter of each word, lowercase the rest
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ')
      .trim();
  }

  /**
   * Infer data type from sample cell value
   */
  private inferDataType(
    worksheet: XLSX.WorkSheet,
    col: number,
    row: number
  ): string {
    const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
    const cell = worksheet[cellAddress];

    if (!cell) return 'texto';

    // Check cell type
    switch (cell.t) {
      case 'n': // number
        // Check if it's a date (Excel stores dates as numbers)
        if (cell.w && /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(cell.w)) {
          return 'fecha';
        }
        return 'numero';
      case 'd': // date
        return 'fecha';
      case 'b': // boolean
        return 'texto';
      default:
        // Check if text looks like a date
        const value = cell.v?.toString() || '';
        if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(value)) {
          return 'fecha';
        }
        // Check if text looks like a number
        if (/^-?\d+([.,]\d+)?$/.test(value.replace(/\s/g, ''))) {
          return 'numero';
        }
        return 'texto';
    }
  }

  onColumnMappingChange(change: ColumnMappingChange): void {
    this.columnConfigs.update((configs) =>
      configs.map((config) =>
        config.excelColumn === change.excelColumn
          ? { ...config, ...change.changes }
          : config
      )
    );
  }

  // --- Import ---
  confirmImport(): void {
    this.isProcessing.set(true);
    // Simulate processing
    setTimeout(() => {
      this.isProcessing.set(false);
      this.imported.emit();
    }, 1500);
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
