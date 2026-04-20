import { Component, input, output, computed } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight, lucideChevronLeft, lucideSave } from '@ng-icons/lucide';

@Component({
  selector: 'app-modal-footer',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideChevronRight, lucideChevronLeft, lucideSave })],
  templateUrl: './modal-footer.component.html',
  styleUrl: './modal-footer.component.scss',
})
export class ModalFooterComponent {
  // Inputs
  readonly currentStep = input<number>(1);
  readonly isLastStep = input<boolean>(false);
  readonly canContinue = input<boolean>(true);
  readonly isSaving = input<boolean>(false);

  /** Single button mode - shows only one button aligned right (e.g., "Cerrar") */
  readonly singleButton = input<boolean>(false);

  // Labels personalizables
  readonly cancelLabel = input<string>('Cancelar');
  readonly backLabel = input<string>('Atrás');
  readonly nextLabel = input<string>('Siguiente');
  readonly saveLabel = input<string>('Guardar');
  readonly savingLabel = input<string>('Guardando...');
  /** Label for single button mode */
  readonly singleButtonLabel = input<string>('Cerrar');

  // Computed: disable all actions while saving
  readonly isDisabled = computed(() => !this.canContinue() || this.isSaving());

  // Outputs
  readonly cancel = output<void>();
  readonly back = output<void>();
  readonly next = output<void>();

  onCancel(): void {
    if (this.isSaving()) return;
    this.cancel.emit();
  }

  onBack(): void {
    if (this.isSaving()) return;
    this.back.emit();
  }

  onNext(): void {
    if (this.isSaving()) return;
    this.next.emit();
  }
}
