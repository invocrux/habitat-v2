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
import { FormSelectComponent, SelectOption } from '../form-select/form-select.component';
import { ModalFooterComponent } from '../modal-footer/modal-footer.component';
import { ModalHeaderComponent } from '../modal-header/modal-header.component';
import { backdropAnimation, modalContentAnimation } from '../../animations';

export interface EditarPilaData {
  proyectoId: string;
  cedulas: string[];
  columna: string;
  valor: string;
}

interface Step {
  number: number;
  label: string;
}

@Component({
  selector: 'app-editar-pila',
  imports: [ReactiveFormsModule, NgIcon, FormSelectComponent, ModalFooterComponent, ModalHeaderComponent],
  templateUrl: './editar-pila.component.html',
  styleUrl: './editar-pila.component.scss',
  animations: [backdropAnimation, modalContentAnimation],
})
export class EditarPilaComponent {
  private readonly destroyRef = inject(DestroyRef);

  // Inputs
  isOpen = input<boolean>(false);
  proyectoId = input.required<string>();
  columnOptions = input<SelectOption[]>([]);

  // Outputs
  closed = output<void>();
  saved = output<EditarPilaData>();

  // Steps configuration
  readonly steps: Step[] = [
    { number: 1, label: 'Cédulas' },
    { number: 2, label: 'Columna' },
    { number: 3, label: 'Valor' },
  ];

  // Form Controls
  cedulasControl = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  columnaControl = new FormControl<string>('', { nonNullable: true, validators: [Validators.required] });
  valorControl = new FormControl('', { nonNullable: true, validators: [Validators.required] });

  // Internal state
  currentStep = signal(1);
  isSaving = signal(false);
  
  // Reactive signals for form values (to trigger computed updates)
  private cedulasValue = signal('');
  private columnaValue = signal('');
  private valorValue = signal('');

  // Parsed cedulas as array
  parsedCedulas = computed(() => {
    const raw = this.cedulasValue();
    if (!raw) return [];
    // Split by commas, spaces, or newlines
    return raw
      .split(/[,\s\n]+/)
      .map(c => c.trim())
      .filter(c => c.length > 0);
  });

  // Can continue to next step
  canContinue = computed(() => {
    const step = this.currentStep();

    if (step === 1) {
      // Read the signal to ensure reactivity
      const cedulas = this.parsedCedulas();
      return cedulas.length > 0;
    }

    if (step === 2) {
      return this.columnaValue().length > 0;
    }

    if (step === 3) {
      return this.valorValue().length > 0;
    }

    return true;
  });

  // Is last step?
  isLastStep = computed(() => this.currentStep() === 3);

  // Dirty: any data entered in any step
  hasUnsavedChanges = computed(() =>
    this.cedulasValue().trim().length > 0 ||
    this.columnaValue().length > 0 ||
    this.valorValue().trim().length > 0,
  );

  constructor() {
    // Reset form when modal closes
    effect(() => {
      if (!this.isOpen()) {
        this.resetForm();
      }
    });

    // Subscribe to form control changes to trigger reactivity
    this.setupFormSubscriptions();
  }

  private setupFormSubscriptions(): void {
    this.cedulasControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => this.cedulasValue.set(value));

    this.columnaControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => this.columnaValue.set(value));

    this.valorControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => this.valorValue.set(value));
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
      this.currentStep.update(step => step - 1);
    }
  }

  // Step indicator helpers
  getStepClasses(stepNumber: number): string {
    if (stepNumber < this.currentStep()) {
      return 'bg-emerald-500 text-white'; // Completed
    }
    if (stepNumber === this.currentStep()) {
      return 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'; // Active
    }
    return 'bg-slate-100 text-slate-400 border border-slate-200'; // Pending
  }

  getLabelClasses(stepNumber: number): string {
    if (stepNumber < this.currentStep()) {
      return 'text-emerald-600 font-bold'; // Completed
    }
    if (stepNumber === this.currentStep()) {
      return 'text-primary-500 font-bold'; // Active
    }
    return 'text-slate-400 font-semibold'; // Pending
  }

  isStepCompleted(stepNumber: number): boolean {
    return stepNumber < this.currentStep();
  }

  getProgressWidth(): string {
    const step = this.currentStep();
    if (step === 1) return '0%';
    if (step === 2) return '50%';
    return '100%';
  }

  onClose(): void {
    if (this.isSaving()) return;
    this.closed.emit();
  }

  onSave(): void {
    // Mark all controls as touched to show validation errors
    this.cedulasControl.markAsTouched();
    this.columnaControl.markAsTouched();
    this.valorControl.markAsTouched();

    if (!this.canContinue() || this.isSaving()) return;

    this.isSaving.set(true);

    const data: EditarPilaData = {
      proyectoId: this.proyectoId(),
      cedulas: this.parsedCedulas(),
      columna: this.columnaControl.value,
      valor: this.valorControl.value,
    };

    this.saved.emit(data);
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

  private resetForm(): void {
    this.cedulasControl.reset('');
    this.columnaControl.reset('');
    this.valorControl.reset('');
    this.currentStep.set(1);
    this.isSaving.set(false);

    // Reset signals
    this.cedulasValue.set('');
    this.columnaValue.set('');
    this.valorValue.set('');

    // Reset touched state
    this.cedulasControl.markAsUntouched();
    this.columnaControl.markAsUntouched();
    this.valorControl.markAsUntouched();
  }
}
