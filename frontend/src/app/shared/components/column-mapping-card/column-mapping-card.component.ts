import {
  Component,
  input,
  output,
  signal,
  effect,
  inject,
  DestroyRef,
  computed,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { FormFieldComponent } from '../form-field/form-field.component';
import { FormSelectComponent, SelectOption } from '../form-select/form-select.component';

export type ProcessType = 'inicio' | 'fin' | 'etapa' | null;

export interface ColumnMapping {
  excelColumn: string;
  fieldName: string;
  dataType: string;
  definesProcess: boolean;
  processType: ProcessType;
  stageNumber: number | null;
  enabled: boolean;
}

export interface ColumnMappingChange {
  excelColumn: string;
  changes: Partial<ColumnMapping>;
}

export interface ProcessTypeOption {
  value: string;
  label: string;
  disabled: boolean;
}

@Component({
  selector: 'app-column-mapping-card',
  imports: [ReactiveFormsModule, FormFieldComponent, FormSelectComponent, NgIcon],
  templateUrl: './column-mapping-card.component.html',
  styleUrl: './column-mapping-card.component.scss',
})
export class ColumnMappingCardComponent {
  private readonly destroyRef = inject(DestroyRef);

  // Inputs
  excelColumn = input.required<string>();
  fieldName = input<string>('');
  dataType = input<string>('texto');
  definesProcess = input<boolean>(false);
  processType = input<ProcessType>(null);
  stageNumber = input<number | null>(null);
  enabled = input<boolean>(true);
  
  // Process validation inputs from parent
  processTypeOptions = input<ProcessTypeOption[]>([]);
  availableStageNumbers = input<number[]>([]);

  // Outputs
  changed = output<ColumnMappingChange>();

  // Form Controls as signals
  fieldNameControl = signal(new FormControl('', { nonNullable: true }));
  dataTypeControl = signal(new FormControl('texto', { nonNullable: true }));
  definesProcessControl = signal(new FormControl(false, { nonNullable: true }));
  processTypeControl = signal(new FormControl<string>('', { nonNullable: true }));
  stageNumberControl = signal(new FormControl<string>('', { nonNullable: true }));

  // Data type options
  readonly dataTypes: SelectOption[] = [
    { value: 'texto', label: 'Texto' },
    { value: 'numero', label: 'Numero' },
    { value: 'fecha', label: 'Fecha' },
    { value: 'moneda', label: 'Moneda' },
    { value: 'usuario', label: 'Usuario' },
    { value: 'ubicacion', label: 'Ubicacion' },
    { value: 'booleano', label: 'Booleano' },
  ];

  // Computed: show process type select when definesProcess is true
  showProcessType = computed(() => this.definesProcess());

  // Computed: show stage number input when processType is 'etapa'
  showStageNumber = computed(() => this.processType() === 'etapa');

  // Computed: filter enabled process type options for the select
  enabledProcessTypeOptions = computed((): SelectOption[] => {
    return this.processTypeOptions()
      .filter((opt) => !opt.disabled)
      .map((opt) => ({ value: opt.value, label: opt.label }));
  });

  // Computed: stage number options for select
  stageNumberOptions = computed((): SelectOption[] => {
    return this.availableStageNumbers().map((n) => ({
      value: n.toString(),
      label: `Etapa ${n}`,
    }));
  });

  // Computed: check if inicio option is available
  hasInicioOption = computed(() => 
    this.enabledProcessTypeOptions().some((o) => o.value === 'inicio')
  );

  // Computed: check if fin option is available
  hasFinOption = computed(() => 
    this.enabledProcessTypeOptions().some((o) => o.value === 'fin')
  );

  constructor() {
    this.setupFieldNameControl();
    this.setupDataTypeControl();
    this.setupDefinesProcessControl();
    this.setupProcessTypeControl();
    this.setupStageNumberControl();
  }

  private setupFieldNameControl(): void {
    effect(() => {
      const ctrl = this.fieldNameControl();
      const value = this.fieldName();
      const isEnabled = this.enabled();

      ctrl.setValue(value, { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.fieldNameControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.emitChange({ fieldName: value }));
  }

  private setupDataTypeControl(): void {
    effect(() => {
      const ctrl = this.dataTypeControl();
      const value = this.dataType();
      const isEnabled = this.enabled();

      ctrl.setValue(value, { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.dataTypeControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.emitChange({ dataType: value }));
  }

  private setupDefinesProcessControl(): void {
    effect(() => {
      const ctrl = this.definesProcessControl();
      const value = this.definesProcess();
      const isEnabled = this.enabled();

      ctrl.setValue(value, { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.definesProcessControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        // When unchecking, also clear processType and stageNumber
        if (!value) {
          this.emitChange({ 
            definesProcess: value, 
            processType: null, 
            stageNumber: null 
          });
        } else {
          this.emitChange({ definesProcess: value });
        }
      });
  }

  private setupProcessTypeControl(): void {
    effect(() => {
      const ctrl = this.processTypeControl();
      const value = this.processType();
      const isEnabled = this.enabled();

      ctrl.setValue(value ?? '', { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.processTypeControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const processType = (value || null) as ProcessType;
        // When changing away from 'etapa', clear stageNumber
        if (processType !== 'etapa') {
          this.emitChange({ processType, stageNumber: null });
        } else {
          this.emitChange({ processType });
        }
      });
  }

  private setupStageNumberControl(): void {
    effect(() => {
      const ctrl = this.stageNumberControl();
      const value = this.stageNumber();
      const isEnabled = this.enabled();

      // Convert number to string for the select
      ctrl.setValue(value?.toString() ?? '', { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.stageNumberControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        // Convert string back to number
        const num = value ? parseInt(value, 10) : null;
        this.emitChange({ stageNumber: num });
      });
  }

  // Toggle enabled state
  onToggleEnabled(): void {
    const newState = !this.enabled();
    // When disabling, also clear process settings
    if (!newState) {
      this.emitChange({ 
        enabled: newState, 
        definesProcess: false, 
        processType: null, 
        stageNumber: null 
      });
    } else {
      this.emitChange({ enabled: newState });
    }
  }

  private emitChange(changes: Partial<ColumnMapping>): void {
    this.changed.emit({
      excelColumn: this.excelColumn(),
      changes,
    });
  }
}
