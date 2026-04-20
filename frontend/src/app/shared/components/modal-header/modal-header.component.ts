import { Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChartPie, lucideX } from '@ng-icons/lucide';

@Component({
  selector: 'app-modal-header',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideX, lucideChartPie })],
  templateUrl: './modal-header.component.html',
  styleUrl: './modal-header.component.scss',
})
export class ModalHeaderComponent {
  // Inputs
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  /** Optional icon name (e.g., 'lucideHistory') */
  readonly icon = input<string>();
  /** Optional technical label shown above title in Source Code Pro (e.g., 'consolidado / reporte') */
  readonly label = input<string>();

  // Outputs
  readonly close = output<void>();

  onClose(): void {
    this.close.emit();
  }
}
