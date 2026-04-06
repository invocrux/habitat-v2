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
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { FormFieldComponent } from '../form-field/form-field.component';
import { FormSelectComponent, SelectOption } from '../form-select/form-select.component';
import { ColumnConfig, DataType, EstadoProyecto, Process, ProcessType, ProcessTypeOption } from '../../../features/proyectos/utils/proyecto.interface';
import { ProcessConfigService } from '../../services/process-config.service';

export interface ColumnMappingChange {
  excelColumn: string;
  changes: Partial<ColumnConfig>;
}

@Component({
  selector: 'app-column-mapping-card',
  imports: [ReactiveFormsModule, FormFieldComponent, FormSelectComponent, NgIcon],
  templateUrl: './column-mapping-card.component.html',
  styleUrl: './column-mapping-card.component.scss',
})
export class ColumnMappingCardComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly processConfigService = inject(ProcessConfigService);

  // Inputs
  excelColumn = input.required<string>();
  fieldName = input<string>('');
  dataType = input<string>('texto');
  esIdentificador = input<boolean>(false);
  definesProcess = input<boolean>(false);
  processType = input<ProcessType>(null);
  stageNumber = input<number | null>(null);
  enabled = input<boolean>(true);
  locked = input<boolean>(false);
  lockReason = input<string>('');

  // Process validation inputs from parent
  processTypeOptions = input<ProcessTypeOption[]>([]);
  availableStageNumbers = input<number[]>([]);

  // Indica si ya hay otro campo marcado como identificador
  hasOtherIdentifier = input<boolean>(false);

  // Inputs para campo personalizado por fase
  esBasico = input<boolean>(true);
  fase = input<EstadoProyecto | null>(null);

  // Inputs de visibilidad (controlados por switches globales del padre)
  showIdentifierOption = input<boolean>(false);
  showProcessOption = input<boolean>(false);
  showFaseOption = input<boolean>(false);

  // Outputs
  changed = output<ColumnMappingChange>();

  // Data type options (values must match DataType enum)
  readonly dataTypes: SelectOption[] = [
    { value: DataType.TEXTO, label: 'Texto' },
    { value: DataType.NUMERO, label: 'Número' },
    { value: DataType.FECHA, label: 'Fecha' },
    { value: DataType.BOOLEAN, label: 'Booleano' },
  ];

  // Opciones de fases para el dropdown
  readonly faseOptions: SelectOption[] = [
    { value: 'FORMULACION', label: 'Formulación' },
    { value: 'EJECUCION', label: 'Ejecución' },
    { value: 'FACTURACION', label: 'Facturación' },
    { value: 'TERMINADO', label: 'Terminado' },
  ];

  // Form Controls as signals
  fieldNameControl = signal(new FormControl('', { nonNullable: true, validators: [Validators.required] }));
  dataTypeControl = signal(new FormControl(this.dataTypes[0].value, { nonNullable: true }));
  esIdentificadorControl = signal(new FormControl(false, { nonNullable: true }));
  definesProcessControl = signal(new FormControl(false, { nonNullable: true }));
  processTypeControl = signal(new FormControl<string>('', { nonNullable: true }));
  stageNumberControl = signal(new FormControl<string>('', { nonNullable: true }));
  
  // Controles para campo personalizado por fase
  esBasicoControl = signal(new FormControl(true, { nonNullable: true }));
  faseControl = signal(new FormControl<string>('', { nonNullable: true }));

  // Computed: mostrar dropdown de fase cuando esBasico es false (campo personalizado)
  // Usa el input esBasico() que se actualiza desde el padre después del emit
  showFaseDropdown = computed(() => !this.esBasico());

  // Computed using service
  showProcessType = computed(() => 
    this.processConfigService.shouldShowProcessType(this.definesProcess())
  );

  showStageNumber = computed(() => 
    this.processConfigService.shouldShowStageNumber(this.processType())
  );

  enabledProcessTypeOptions = computed(() => 
    this.processConfigService.getEnabledProcessTypeOptions(this.processTypeOptions())
  );

  stageNumberOptions = computed(() => {
    // Keep the "Etapa X" label format for this component
    return this.availableStageNumbers().map((n) => ({
      value: n.toString(),
      label: `Etapa ${n}`,
    }));
  });

  hasInicioOption = computed(() => 
    this.processConfigService.hasInicioOption(this.enabledProcessTypeOptions())
  );

  hasFinOption = computed(() => 
    this.processConfigService.hasFinOption(this.enabledProcessTypeOptions())
  );

  disabledOptionMessage = computed(() =>
    this.processConfigService.getDisabledOptionMessage(this.enabledProcessTypeOptions())
  );

  constructor() {
    this.setupFieldNameControl();
    this.setupDataTypeControl();
    this.setupEsIdentificadorControl();
    this.setupDefinesProcessControl();
    this.setupProcessTypeControl();
    this.setupStageNumberControl();
    this.setupEsBasicoControl();
    this.setupFaseControl();
  }

  private setupFieldNameControl(): void {
    effect(() => {
      const ctrl = this.fieldNameControl();
      const value = this.fieldName();
      const isEnabled = this.enabled() && !this.locked();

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
      const isEnabled = this.enabled() && !this.locked();

      ctrl.setValue(value, { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.dataTypeControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.emitChange({ dataType: value as DataType }));
  }

  private setupEsIdentificadorControl(): void {
    effect(() => {
      const ctrl = this.esIdentificadorControl();
      const value = this.esIdentificador();
      const isEnabled = this.enabled() && !this.locked();
      const hasOther = this.hasOtherIdentifier();

      ctrl.setValue(value, { emitEvent: false });
      // Deshabilitar si no está enabled O si ya hay otro identificador y este no lo es
      const shouldDisable = !isEnabled || (hasOther && !value);
      shouldDisable ? ctrl.disable({ emitEvent: false }) : ctrl.enable({ emitEvent: false });
    });

    this.esIdentificadorControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.emitChange({ esIdentificador: value }));
  }

  private setupDefinesProcessControl(): void {
    effect(() => {
      const ctrl = this.definesProcessControl();
      const value = this.definesProcess();
      const isEnabled = this.enabled() && !this.locked();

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
      const isEnabled = this.enabled() && !this.locked();

      ctrl.setValue(this.processConfigService.processTypeToString(value), { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.processTypeControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const processType = this.processConfigService.stringToProcessType(value);
        // When changing away from ETAPA, clear stageNumber
        if (processType !== Process.ETAPA) {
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
      const isEnabled = this.enabled() && !this.locked();

      // Convert number to string for the select
      ctrl.setValue(value?.toString() ?? '', { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    // Auto-select when only one stage number is available
    effect(() => {
      const options = this.stageNumberOptions();
      const currentStageNumber = this.stageNumber();
      const ctrl = this.stageNumberControl();

      if (options.length === 1 && this.showStageNumber()) {
        // Siempre mostrar el valor en el control y deshabilitarlo
        ctrl.setValue(options[0].value, { emitEvent: false });
        ctrl.disable({ emitEvent: false });
        // Emitir al padre solo si todavía no tiene el valor asignado
        if (currentStageNumber === null) {
          const onlyOption = this.processConfigService.parseStageNumber(options[0].value);
          this.emitChange({ stageNumber: onlyOption });
        }
      } else {
        const isEnabled = this.enabled() && !this.locked();
        isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
      }
    });

    this.stageNumberControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const num = this.processConfigService.parseStageNumber(value);
        this.emitChange({ stageNumber: num });
      });
  }

  private setupEsBasicoControl(): void {
    effect(() => {
      const ctrl = this.esBasicoControl();
      const value = this.esBasico();
      const isEnabled = this.enabled() && !this.locked();

      // El checkbox muestra "Campo por fase", así que invertimos: esBasico=true -> checkbox OFF
      ctrl.setValue(!value, { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.esBasicoControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((isCustomField) => {
        // isCustomField = true significa checkbox ON = campo personalizado = esBasico: false
        if (!isCustomField) {
          // Si desmarca el checkbox, limpiar la fase también
          this.emitChange({ esBasico: true, fase: null });
        } else {
          this.emitChange({ esBasico: false });
        }
      });
  }

  private setupFaseControl(): void {
    effect(() => {
      const ctrl = this.faseControl();
      const value = this.fase();
      const isEnabled = this.enabled() && !this.locked();

      ctrl.setValue(value ?? '', { emitEvent: false });
      isEnabled ? ctrl.enable({ emitEvent: false }) : ctrl.disable({ emitEvent: false });
    });

    this.faseControl()
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const fase = value ? (value as EstadoProyecto) : null;
        this.emitChange({ fase });
      });
  }

  // Toggle enabled state
  onToggleEnabled(): void {
    if (this.locked()) return;

    const newState = !this.enabled();
    // When disabling, also clear process settings, identifier, and custom field settings
    if (!newState) {
      this.emitChange({
        enabled: newState,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        esBasico: true,
        fase: null,
      });
    } else {
      this.emitChange({ enabled: newState });
    }
  }

  private emitChange(changes: Partial<ColumnConfig>): void {
    this.changed.emit({
      excelColumn: this.excelColumn(),
      changes,
    });
  }
}
