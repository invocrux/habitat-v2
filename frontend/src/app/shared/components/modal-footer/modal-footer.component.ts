import { Component, input, output, computed } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-modal-footer',
  imports: [NgIcon],
  templateUrl: './modal-footer.component.html',
  styleUrl: './modal-footer.component.scss',
})
export class ModalFooterComponent {
  // Inputs
  currentStep = input<number>(1);
  isLastStep = input<boolean>(false);
  canContinue = input<boolean>(true);
  isSaving = input<boolean>(false);
  
  // Labels personalizables
  cancelLabel = input<string>('Cancelar');
  backLabel = input<string>('Atrás');
  nextLabel = input<string>('Siguiente');
  saveLabel = input<string>('Guardar');
  savingLabel = input<string>('Guardando...');

  // Computed: disable all actions while saving
  isDisabled = computed(() => !this.canContinue() || this.isSaving());

  // Outputs
  cancel = output<void>();
  back = output<void>();
  next = output<void>();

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
