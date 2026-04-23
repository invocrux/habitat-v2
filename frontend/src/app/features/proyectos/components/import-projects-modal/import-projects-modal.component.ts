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
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideFileSpreadsheet,
  lucideUpload,
  lucideX,
  lucideTriangleAlert,
  lucideInfo,
} from '@ng-icons/lucide';
import {
  FormFieldComponent,
  FormSelectComponent,
  LoadingStateComponent,
  ProgressOverlayComponent,
} from '../../../../shared/components';
import * as XLSX from 'xlsx';
import { ProyectoService } from '../../services/proyecto.service';
import {
  DataType,
  DuplicateCheckResult,
  DuplicateItem,
  EstadoProyecto,
  IColumnMappings,
} from '../../utils';
import { FaseType } from '../../../fases/utils/fase.config';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize } from 'rxjs';
import { ErrorHandlerService } from '../../../../shared/services';
import { SockectService } from '../../../../core/services/socket.service';
import { alertCardAnimation } from '../../../../shared/animations';

// Store the workbook to avoid re-reading the file
type WorkbookCache = XLSX.WorkBook | null;

export type DuplicateAction = 'MOVER' | 'OMITIR' | null;

@Component({
  selector: 'app-import-projects-modal',
  imports: [
    NgIcon,
    FormFieldComponent,
    FormSelectComponent,
    LoadingStateComponent,
    ProgressOverlayComponent,
    ReactiveFormsModule,
  ],
  viewProviders: [
    provideIcons({
      lucideX,
      lucideUpload,
      lucideFileSpreadsheet,
      lucideTriangleAlert,
      lucideInfo,
    }),
  ],
  templateUrl: './import-projects-modal.component.html',
  styleUrl: './import-projects-modal.component.scss',
  animations: [alertCardAnimation],
})
export class ImportProjectsModalComponent {
  // Services
  private readonly service = inject(ProyectoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly handleError = inject(ErrorHandlerService);
  readonly socket = inject(SockectService);

  // Inputs
  /** ID del proyecto existente. Si viene, estamos en modo "agregar beneficiarios" */
  proyectoId = input<string | null>(null);
  /** Nombre del proyecto existente (para mostrar en UI) */
  projectName = input<string>('');
  /** Fase actual del proyecto */
  fase = input<FaseType | null>(null);

  // Outputs
  closed = output<void>();
  /** Emite { id, nombre } del proyecto nuevo (solo en modo crear nuevo), o null en modo agregar existente. */
  imported = output<{ id: string; nombre: string } | null>();

  // Refs
  fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  // File state
  selectedFile = signal<File | null>(null);
  sheets = signal<{ value: string; label: string }[]>([]);
  selectedSheet = signal<string>('');
  isDragOver = signal<boolean>(false);

  // Form controls
  sheetControl = new FormControl('', { nonNullable: true });
  projectNameControl = new FormControl('', { nonNullable: true, validators: Validators.required });
  isProjectNameValid = signal<boolean>(false);

  // Processing state
  isProcessing = signal<boolean>(false);

  /**
   * True from the moment a file is selected/dropped until the workbook is
   * parsed and (in add-to-existing mode) duplicate validation completes.
   * During this window the import CTA must stay disabled.
   */
  isPreparingFile = signal<boolean>(false);

  // Duplicate check state (solo modo agregar existente)
  isCheckingDuplicates = signal<boolean>(false);
  duplicateCheckResult = signal<DuplicateCheckResult | null>(null);
  selectedDuplicateAction = signal<DuplicateAction>(null);
  identifierFieldName = signal<string | null>(null);

  // Cached workbook
  private workbook: WorkbookCache = null;

  readonly isAddToExistingMode = computed(() => !!this.proyectoId());
  readonly showSheetSelector = computed(() => this.sheets().length > 1);

  constructor() {
    // Sync project name validity
    this.projectNameControl.statusChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.isProjectNameValid.set(this.projectNameControl.valid));

    // When sheet changes, reset duplicate state
    this.sheetControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.selectedSheet.set(value);
        this.resetDuplicateState();
      });
  }

  // ---- Computed: canImport ----
  canImport = computed(() => {
    if (this.isProcessing() || this.isCheckingDuplicates() || this.isPreparingFile()) return false;
    if (!this.selectedFile() || !this.selectedSheet()) return false;

    // Modo crear nuevo: requiere nombre de proyecto
    if (!this.isAddToExistingMode()) {
      return this.isProjectNameValid();
    }

    // Modo agregar existente: si hay duplicados, se requiere elegir una acción
    const result = this.duplicateCheckResult();
    if (result && result.duplicates.length > 0) {
      return this.selectedDuplicateAction() !== null;
    }

    return true;
  });

  // ---- File Handling ----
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
    if (files && files.length > 0) this.handleFile(files[0]);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) this.handleFile(input.files[0]);
  }

  triggerFileInput(): void {
    this.fileInput()?.nativeElement.click();
  }

  private handleFile(file: File): void {
    const validExtensions = ['.xlsx', '.csv'];
    const nameWithoutExtension = file.name.replace(/\.(xlsx|csv)$/i, '');
    const extension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

    if (!validExtensions.includes(extension)) {
      console.error('Formato de archivo no valido');
      return;
    }

    this.isPreparingFile.set(true);
    this.selectedFile.set(file);
    this.projectNameControl.setValue(nameWithoutExtension);
    this.analyzeFileStructure(file);
  }

  removeFile(): void {
    this.selectedFile.set(null);
    this.sheets.set([]);
    this.selectedSheet.set('');
    this.sheetControl.setValue('');
    this.workbook = null;
    this.isPreparingFile.set(false);
    this.resetDuplicateState();
    if (this.fileInput()) {
      this.fileInput()!.nativeElement.value = '';
    }
  }

  // ---- File Analysis ----
  private analyzeFileStructure(file: File): void {
    const reader = new FileReader();

    reader.onload = (e: ProgressEvent<FileReader>) => {
      try {
        const data = e.target?.result;
        this.workbook = XLSX.read(data, { type: 'array', cellDates: true });

        const sheetNames = this.workbook.SheetNames;
        const sheets = sheetNames.map((name) => ({ value: name, label: name }));
        this.sheets.set(sheets);

        // Auto-select first sheet (triggers valueChanges -> resetDuplicateState)
        if (sheets.length > 0) {
          this.sheetControl.setValue(sheets[0].value);
        }

        // En modo agregar existente, iniciar chequeo de duplicados automáticamente.
        // isPreparingFile se mantendrá true hasta que checkForDuplicates termine.
        if (this.isAddToExistingMode() && sheets.length > 0) {
          this.checkForDuplicates();
        } else {
          // Modo nuevo proyecto o sin hojas: preparación terminada
          this.isPreparingFile.set(false);
        }
      } catch (error) {
        console.error('Error reading file:', error);
        this.sheets.set([]);
        this.isPreparingFile.set(false);
      }
    };

    reader.onerror = () => {
      console.error('Error reading file');
      this.sheets.set([]);
      this.isPreparingFile.set(false);
    };

    reader.readAsArrayBuffer(file);
  }

  // ---- Duplicate Checking ----
  private checkForDuplicates(): void {
    const proyectoId = this.proyectoId();
    if (!proyectoId) {
      this.isPreparingFile.set(false);
      return;
    }

    this.isCheckingDuplicates.set(true);
    this.resetDuplicateState(false); // reset sin limpiar archivo

    this.service
      .obtenerValoresIdentificador(proyectoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.isCheckingDuplicates.set(false);
          this.isPreparingFile.set(false);
          return this.handleError.handle(err);
        }),
        finalize(() => {
          this.isCheckingDuplicates.set(false);
          this.isPreparingFile.set(false);
        }),
      )
      .subscribe((response) => {
        this.identifierFieldName.set(response.identifierFieldName);

        if (!response.identifierFieldName || response.values.length === 0) {
          // Sin identificador configurado: no hay duplicados posibles
          return;
        }

        const excelCol = this.findIdentifierExcelColumn(response.identifierFieldName);
        if (!excelCol) return;

        const excelValues = this.getExcelColumnValues(excelCol);
        const existingMap = new Map(response.values.map((v) => [v.value.toLowerCase().trim(), v.fase]));

        const duplicates: DuplicateItem[] = [];
        const newRecords: string[] = [];

        for (const val of excelValues) {
          const normalizedVal = val.toLowerCase().trim();
          if (existingMap.has(normalizedVal)) {
            duplicates.push({ value: val, fase: existingMap.get(normalizedVal)! });
          } else {
            newRecords.push(val);
          }
        }

        if (duplicates.length > 0) {
          this.duplicateCheckResult.set({
            duplicates,
            newRecords,
            totalExcel: excelValues.length,
          });
        }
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
      .map((row) => String(row[excelColumn] ?? '').trim())
      .filter((v) => v !== '');
  }

  // ---- Import ----
  doImport(): void {
    this.socket.resetProgress();

    if (this.isAddToExistingMode()) {
      this.importToExistingProject();
    } else {
      this.importNewProject();
    }
  }

  private importNewProject(): void {
    if (!this.workbook || this.projectNameControl.invalid) return;

    this.isProcessing.set(true);
    const columnMappings = this.buildColumnMappings(null);
    const data = this.buildImportData(columnMappings);

    this.service
      .importarExcel({
        nombre: this.projectNameControl.getRawValue(),
        columnMappings,
        data,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isProcessing.set(false)),
      )
      .subscribe((res) => {
        this.imported.emit({ id: res.idProyecto, nombre: this.projectNameControl.getRawValue() });
      });
  }

  private importToExistingProject(): void {
    const proyectoId = this.proyectoId();
    if (!this.workbook || !proyectoId) return;

    this.isProcessing.set(true);

    const faseActual = this.mapBackendFaseToUI(this.fase());
    const columnMappings = this.buildColumnMappings(faseActual);
    const data = this.buildImportData(columnMappings);

    const payload: Parameters<ProyectoService['importarExcel']>[0] = {
      proyectoId,
      nombre: this.projectName() || 'Proyecto',
      columnMappings,
      data,
    };

    const duplicateAction = this.selectedDuplicateAction();
    if (duplicateAction) {
      payload.duplicateAction = duplicateAction;
      payload.fase = faseActual ?? undefined;
    }

    this.service
      .importarExcel(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isProcessing.set(false)),
      )
      .subscribe(() => {
        this.imported.emit(null);
      });
  }

  /**
   * Construye los column mappings con los defaults automáticos.
   * fieldName = header Excel literal (sin humanizar).
   * fase = fase actual (para modo agregar existente) o null (para nuevo proyecto).
   */
  private buildColumnMappings(faseActual: EstadoProyecto | null): IColumnMappings[] {
    if (!this.workbook) return [];

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return [];

    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    const mappings: IColumnMappings[] = [];

    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c: col });
      const cell = worksheet[cellAddress];
      const columnName = cell?.v?.toString() || XLSX.utils.encode_col(col);
      const dataType = this.inferDataType(worksheet, col, range.s.r + 1);

      mappings.push({
        excelColumn: columnName,
        fieldName: columnName, // literal — sin humanizar
        dataType,
        esIdentificador: false,
        esBasico: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        fase: faseActual,
      });
    }

    return mappings;
  }

  /**
   * Construye el array de data para importar usando los mappings dados.
   */
  private buildImportData(columnMappings: IColumnMappings[]): Record<string, unknown>[] {
    if (!this.workbook) return [];

    const sheetName = this.selectedSheet();
    const worksheet = this.workbook.Sheets[sheetName];
    if (!worksheet) return [];

    const allData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      { defval: '', raw: false, dateNF: 'dd/mm/yyyy' },
    );

    return allData
      .map((row, index) => {
        const transformedRow: Record<string, unknown> = { _rowIndex: index + 1 };
        for (const mapping of columnMappings) {
          transformedRow[mapping.fieldName] = row[mapping.excelColumn] ?? null;
        }
        return transformedRow;
      })
      .filter((row) => this.hasMeaningfulData(row));
  }

  private hasMeaningfulData(row: Record<string, unknown>): boolean {
    return Object.entries(row).some(([key, value]) => {
      if (key === '_rowIndex') return false;
      if (value === null || value === undefined) return false;
      if (typeof value === 'string') return value.trim().length > 0;
      return true;
    });
  }

  // ---- Helpers ----
  private resetDuplicateState(clearFile = false): void {
    this.isCheckingDuplicates.set(false);
    this.duplicateCheckResult.set(null);
    this.selectedDuplicateAction.set(null);
    this.identifierFieldName.set(null);
    if (clearFile) {
      this.selectedFile.set(null);
      this.sheets.set([]);
      this.workbook = null;
    }
  }

  private mapBackendFaseToUI(fase: string | null): EstadoProyecto | null {
    if (!fase) return null;
    const upper = fase.toUpperCase();
    if (upper === 'FORMULACION') return 'FORMULACION';
    if (upper === 'EJECUCION') return 'EJECUCION';
    if (upper === 'FACTURACION') return 'FACTURACION';
    if (upper === 'RECHAZADO' || upper === 'TERMINADO') return 'TERMINADO';
    return null;
  }

  private inferDataType(worksheet: XLSX.WorkSheet, col: number, row: number): DataType {
    const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
    const cell = worksheet[cellAddress];

    if (!cell) return DataType.TEXTO;

    switch (cell.t) {
      case 'n':
        if (cell.w && /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(cell.w)) return DataType.FECHA;
        return DataType.NUMERO;
      case 'd':
        return DataType.FECHA;
      case 'b':
        return DataType.BOOLEAN;
      default: {
        const value = cell.v?.toString() || '';
        if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(value)) return DataType.FECHA;
        if (/^-?\d+([.,]\d+)?$/.test(value.replace(/\s/g, ''))) return DataType.NUMERO;
        return DataType.TEXTO;
      }
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  cancel(): void {
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (this.isProcessing() || this.isCheckingDuplicates()) return;
    if (this.selectedFile()) return;
    if (event.target === event.currentTarget) {
      this.cancel();
    }
  }
}
