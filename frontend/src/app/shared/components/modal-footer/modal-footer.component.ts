import { Component, input, output } from '@angular/core';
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
  
  // Labels personalizables
  cancelLabel = input<string>('Cancelar');
  backLabel = input<string>('Atrás');
  nextLabel = input<string>('Siguiente');
  saveLabel = input<string>('Guardar');

  // Outputs
  cancel = output<void>();
  back = output<void>();
  next = output<void>();

  onCancel(): void {
    this.cancel.emit();
  }

  onBack(): void {
    this.back.emit();
  }

  onNext(): void {
    this.next.emit();
  }
}
