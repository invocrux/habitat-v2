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
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  /** Optional icon name (e.g., 'lucideHistory') */
  readonly icon = input<string>();

  // Outputs
  readonly close = output<void>();

  onClose(): void {
    this.close.emit();
  }
}
