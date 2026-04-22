import {
  Component,
  input,
  output,
  signal,
  computed,
  inject,
  DestroyRef,
  effect,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { FormFieldComponent } from '../form-field/form-field.component';
import { FormSelectComponent, SelectOption } from '../form-select/form-select.component';
import { ModalFooterComponent } from '../modal-footer/modal-footer.component';
import { ModalHeaderComponent } from '../modal-header/modal-header.component';
import { backdropAnimation, modalContentAnimation } from '../../animations';
import {
  DataType,
  Process,
  ProcessType,
  ProcessTypeOption,
} from '../../../features/proyectos/utils/proyecto.interface';
import { ProcessConfigService } from '../../services/process-config.service';

export interface StageField {
  fieldName: string;
  stageNumber: number;
}

export interface AddFieldData {
  campoId?: string;
  proyectoId: string;
  fase: string;
  fieldName: string;
  dataType: DataType;
  defaultValue: string | null;
  listOptions: string[];
  definesProcess: boolean;
  processType: ProcessType;
  stageNumber: number | null;
  displacedField: { fieldName: string; newStageNumber: number } | null;
}

export interface FieldEditInitData {
  campoId: string;
  fieldName: string;
  definesProcess: boolean;
  processType: ProcessType;
  stageNumber: number | null;
}

interface Step {
  number: number;
  label: string;
}

@Component({
  selector: 'app-add-field-modal',
  imports: [ReactiveFormsModule, NgIcon, FormFieldComponent, FormSelectComponent, ModalFooterComponent, ModalHeaderComponent],
  templateUrl: './add-field-modal.component.html',
  styleUrl: './add-field-modal.component.scss',
  animations: [backdropAnimation, modalContentAnimation],
})
export class AddFieldModalComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly processConfigService = inject(ProcessConfigService);

  // Inputs
  isOpen = input<boolean>(false);
  proyectoId = input.required<string>();
  fase = input.required<string>();
  mode = input<'create' | 'edit'>('create');
  editData = input<FieldEditInitData | null>(null);
  
  // Process validation inputs from parent
  processTypeOptions = input<ProcessTypeOption[]>([
    { value: Process.INICIO, label: 'Inicio del proceso', disabled: false },
    { value: Process.ETAPA, label: 'Definir etapa del proceso', disabled: false },
    { value: Process.FIN, label: 'Fin del proceso', disabled: false },
  ]);

  // Next available stage number (max allowed = this value)
  nextAvailableStage = input<number>(1);

  // Existing ETAPA fields with their stage numbers (for conflict detection)
  existingStages = input<StageField[]>([]);

  // Outputs
  closed = output<void>();
  saved = output<AddFieldData>();

  // Data type options
  readonly dataTypes: SelectOption[] = [
    { value: DataType.TEXTO, label: 'Texto corto' },
    { value: DataType.NUMERO, label: 'Número' },
    { value: DataType.FECHA, label: 'Fecha' },
    { value: DataType.BOOLEAN, label: 'Sí / No' },
    { value: DataType.LIST, label: 'Lista de selección' },
  ];

  // Steps configuration
  readonly steps: Step[] = [
    { number: 1, label: 'Campo' },
    { number: 2, label: 'Proceso' },
  ];

  // Form Controls
  fieldNameControl = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  dataTypeControl = new FormControl<string>('', { nonNullable: true, validators: [Validators.required] });
  defaultValueControl = new FormControl('', { nonNullable: true });
  definesProcessControl = new FormControl(false, { nonNullable: true });
  processTypeControl = new FormControl<string>('', { nonNullable: true });
  stageNumberControl = new FormControl<string>('', { nonNullable: true });
  newListOptionControl = new FormControl('', { nonNullable: true });

  // Internal state
  currentStep = signal(1);
  definesProcess = signal(false);
  processType = signal<ProcessType>(null);
  isSaving = signal(false);
  selectedDataType = signal<string>('');
  listOptions = signal<string[]>([]);

  // Computed: whether selected type is LIST
  isListType = computed(() => this.selectedDataType() === DataType.LIST);
  
  // Form validity signals (updated via subscriptions)
  private formValiditySignal = signal(false);
  private fieldNameValid = signal(false);
  private dataTypeValid = signal(false);
  private processTypeValue = signal('');
  stageNumberValue = signal('');

  // Computed using service
  showStageNumber = computed(() =>
    this.processConfigService.shouldShowStageNumber(this.processType())
  );

  enabledProcessTypeOptions = computed(() =>
    this.processConfigService.getEnabledProcessTypeOptions(this.processTypeOptions())
  );

  disabledOptionMessage = computed(() =>
    this.processConfigService.getDisabledOptionMessage(this.enabledProcessTypeOptions())
  );

  // Field currently occupying the entered stage number (null if no conflict)
  conflictingField = computed<StageField | null>(() => {
    const stageNum = parseInt(this.stageNumberValue(), 10);
    if (!stageNum || !this.showStageNumber()) return null;
    return this.existingStages().find(s => s.stageNumber === stageNum) ?? null;
  });

  // True when stage number is within valid range [1, nextAvailableStage]
  isStageNumberValid = computed(() => {
    const val = parseInt(this.stageNumberValue(), 10);
    if (!val) return false;
    return val >= 1 && val <= this.nextAvailableStage();
  });

  // Form validity as a readonly signal
  isFormValid = this.formValiditySignal.asReadonly();

  // Can continue to next step or save
  canContinue = computed(() => {
    const step = this.currentStep();

    if (step === 1) {
      const nameOk = this.fieldNameValid();
      const typeOk = this.mode() === 'create' ? this.dataTypeValid() : true;
      if (!nameOk || !typeOk) return false;
      // LIST type requires at least one option
      if (this.isListType() && this.listOptions().length === 0) return false;
      return true;
    }

    if (step === 2) {
      // Step 2: process type required, stage number if ETAPA
      const hasProcessType = !!this.processTypeValue();
      if (!hasProcessType) return false;

      if (this.processType() === Process.ETAPA) {
        return this.isStageNumberValid();
      }
      return true;
    }

    return true;
  });

  // Is last step?
  isLastStep = computed(() => {
    // If defines process, step 2 is last
    // If not defines process, step 1 is last
    return this.definesProcess() ? this.currentStep() === 2 : this.currentStep() === 1;
  });

  constructor() {
    this.setupDefinesProcessSubscription();
    this.setupProcessTypeSubscription();
    this.setupFormValiditySubscription();
    
    // Reset form when modal closes
    effect(() => {
      if (!this.isOpen()) {
        this.resetForm();
      }
    });

    // Prefill form cuando abre en modo edición
    effect(() => {
      if (this.isOpen() && this.mode() === 'edit') {
        const data = this.editData();
        if (data) {
          this.prefillForEdit(data);
        }
      }
    });
  }

  private setupDefinesProcessSubscription(): void {
    this.definesProcessControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.definesProcess.set(value);
        
        if (value) {
          // Add required validator when process is enabled
          this.processTypeControl.setValidators([Validators.required]);
          // Auto-advance to step 2
          this.currentStep.set(2);
        } else {
          // Remove validators and clear controls when disabled
          this.processTypeControl.clearValidators();
          this.stageNumberControl.clearValidators();
          this.processConfigService.clearProcessControls({
            definesProcessControl: this.definesProcessControl,
            processTypeControl: this.processTypeControl,
            stageNumberControl: this.stageNumberControl,
          });
          this.processType.set(null);
          // Stay on step 1
          this.currentStep.set(1);
        }
        
        this.processTypeControl.updateValueAndValidity();
        this.stageNumberControl.updateValueAndValidity();
      });
  }

  private setupProcessTypeSubscription(): void {
    this.processTypeControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const processType = this.processConfigService.stringToProcessType(value);
        this.processType.set(processType);
        
        // Add/remove required validator for stage number based on process type
        if (processType === Process.ETAPA) {
          this.stageNumberControl.setValidators([Validators.required]);
        } else {
          this.stageNumberControl.clearValidators();
          this.processConfigService.clearStageNumberIfNeeded(processType, this.stageNumberControl);
        }
        
        this.stageNumberControl.updateValueAndValidity();
      });
  }

  private setupFormValiditySubscription(): void {
    // Listen to all controls that affect form validity
    this.fieldNameControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.fieldNameValid.set(this.fieldNameControl.valid);
        this.updateFormValidity();
      });
    
    this.dataTypeControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.dataTypeValid.set(this.dataTypeControl.valid);
        this.selectedDataType.set(value);
        // Limpiar opciones si el usuario cambia a un tipo diferente de LIST
        if (value !== DataType.LIST) {
          this.listOptions.set([]);
          this.newListOptionControl.reset('');
        }
        this.updateFormValidity();
      });
    
    this.definesProcessControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.updateFormValidity());
    
    this.processTypeControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.processTypeValue.set(this.processTypeControl.value);
        this.updateFormValidity();
      });
    
    this.stageNumberControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.stageNumberValue.set(this.stageNumberControl.value);
        this.updateFormValidity();
      });
    
    // Initial check
    this.fieldNameValid.set(this.fieldNameControl.valid);
    this.dataTypeValid.set(this.dataTypeControl.valid);
    this.processTypeValue.set(this.processTypeControl.value);
    this.stageNumberValue.set(this.stageNumberControl.value);
    this.updateFormValidity();
  }

  private updateFormValidity(): void {
    const hasName = this.fieldNameControl.valid;
    const hasType = this.mode() === 'create' ? this.dataTypeControl.valid : true;
    
    if (!hasName || !hasType) {
      this.formValiditySignal.set(false);
      return;
    }

    // LIST type requires at least one option
    if (this.mode() === 'create' && this.isListType() && this.listOptions().length === 0) {
      this.formValiditySignal.set(false);
      return;
    }
    
    if (this.definesProcess()) {
      const hasProcessType = !!this.processTypeControl.value;
      if (!hasProcessType) {
        this.formValiditySignal.set(false);
        return;
      }
      
      if (this.processType() === Process.ETAPA) {
        this.formValiditySignal.set(!!this.stageNumberControl.value);
        return;
      }
    }
    
    this.formValiditySignal.set(true);
  }

  // Step navigation
  nextStep(): void {
    if (this.isLastStep()) {
      this.onSave();
    } else {
      this.currentStep.update(step => step + 1);
    }
  }

  previousStep(): void {
    if (this.currentStep() > 1) {
      // Disable the switch when going back from step 2
      this.definesProcessControl.setValue(false);
    }
  }

  // Step indicator helpers
  getStepClasses(stepNumber: number): string {
    if (stepNumber < this.currentStep()) {
      return 'bg-emerald-500 text-white'; // Completed
    }
    if (stepNumber === this.currentStep()) {
      return 'bg-primary-500 text-white'; // Active
    }
    return 'bg-slate-200 text-slate-500'; // Pending
  }

  getLabelClasses(stepNumber: number): string {
    if (stepNumber < this.currentStep()) {
      return 'text-emerald-600 font-semibold'; // Completed
    }
    if (stepNumber === this.currentStep()) {
      return 'text-primary-600 font-semibold'; // Active
    }
    return 'text-slate-400'; // Pending
  }

  isStepCompleted(stepNumber: number): boolean {
    return stepNumber < this.currentStep();
  }

  onClose(): void {
    if (this.isSaving()) return;
    this.closed.emit();
  }

  onSave(): void {
    // Mark all controls as touched to show validation errors
    this.fieldNameControl.markAsTouched();
    this.dataTypeControl.markAsTouched();
    
    if (!this.isFormValid() || this.isSaving()) return;

    this.isSaving.set(true);

    const conflicting = this.conflictingField();
    const data: AddFieldData = {
      ...(this.mode() === 'edit' && this.editData() ? { campoId: this.editData()!.campoId } : {}),
      proyectoId: this.proyectoId(),
      fase: this.fase(),
      fieldName: this.fieldNameControl.value,
      dataType: this.dataTypeControl.value as DataType,
      defaultValue: this.defaultValueControl.value || null,
      listOptions: this.isListType() ? this.listOptions() : [],
      definesProcess: this.definesProcess(),
      processType: this.processType(),
      stageNumber: this.processConfigService.parseStageNumber(this.stageNumberControl.value),
      displacedField: conflicting
        ? { fieldName: conflicting.fieldName, newStageNumber: this.nextAvailableStage() }
        : null,
    };

    this.saved.emit(data);
  }

  // List options management
  addListOption(): void {
    const raw = this.newListOptionControl.value.trim();
    if (!raw) return;
    // Evitar duplicados (case-insensitive)
    const exists = this.listOptions().some(o => o.toLowerCase() === raw.toLowerCase());
    if (exists) return;
    this.listOptions.update(opts => [...opts, raw]);
    this.newListOptionControl.reset('');
    this.updateFormValidity();
  }

  removeListOption(index: number): void {
    this.listOptions.update(opts => opts.filter((_, i) => i !== index));
    this.updateFormValidity();
  }

  onListOptionKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addListOption();
    }
  }

  /** Called by parent when save completes (success or error) */
  finishSaving(): void {
    this.isSaving.set(false);
  }

  onBackdropClick(event: MouseEvent): void {
    if (this.isSaving()) return;
    if (this.hasUnsavedChanges()) return;
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.onClose();
    }
  }

  // Dirty: any field has been filled
  hasUnsavedChanges = computed(() =>
    this.fieldNameControl.value.trim().length > 0 ||
    this.dataTypeControl.value.length > 0 ||
    this.listOptions().length > 0 ||
    this.definesProcess(),
  );

  private prefillForEdit(data: FieldEditInitData): void {
    // Setear nombre
    this.fieldNameControl.setValue(data.fieldName);
    this.fieldNameControl.markAsTouched();

    // Setear proceso — primero activar el switch si aplica
    if (data.definesProcess && data.processType) {
      this.definesProcessControl.setValue(true);
      // El effect de definesProcess se encarga de ir a step 2
      // Dar un tick para que el effect corra, luego setear processType
      setTimeout(() => {
        this.processTypeControl.setValue(data.processType ?? '');
        if (data.stageNumber !== null) {
          this.stageNumberControl.setValue(String(data.stageNumber));
        }
      }, 0);
    }
  }

  private resetForm(): void {
    this.fieldNameControl.reset('');
    this.dataTypeControl.reset('');
    this.defaultValueControl.reset('');
    this.definesProcessControl.reset(false);
    this.processTypeControl.reset('');
    this.stageNumberControl.reset('');
    this.newListOptionControl.reset('');
    this.definesProcess.set(false);
    this.processType.set(null);
    this.selectedDataType.set('');
    this.listOptions.set([]);
    this.currentStep.set(1);
    this.isSaving.set(false);
    
    // Reset validity signals
    this.fieldNameValid.set(false);
    this.dataTypeValid.set(false);
    this.processTypeValue.set('');
    this.stageNumberValue.set('');
    
    // Reset touched state
    this.fieldNameControl.markAsUntouched();
    this.dataTypeControl.markAsUntouched();
  }
}
