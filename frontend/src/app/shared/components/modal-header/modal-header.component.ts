import { Component, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-modal-header',
  imports: [NgIcon],
  templateUrl: './modal-header.component.html',
  styleUrl: './modal-header.component.scss',
})
export class ModalHeaderComponent {
  // Inputs
  title = input.required<string>();

  // Outputs
  close = output<void>();

  onClose(): void {
    this.close.emit();
  }
}
