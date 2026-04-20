import { Component, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideClipboardList,
  lucideFileSpreadsheet,
  lucideLayoutGrid,
  lucideListFilter,
} from '@ng-icons/lucide';
import { PrimaryButtonComponent } from '@shared/components/primary-button/primary-button.component';

@Component({
  selector: 'app-welcome-consolidado',
  standalone: true,
  imports: [PrimaryButtonComponent, NgIcon],
  viewProviders: [
    provideIcons({
      lucideFileSpreadsheet,
      lucideListFilter,
      lucideClipboardList,
      lucideLayoutGrid,
    }),
  ],
  templateUrl: './welcome-consolidado.component.html',
  styleUrl: './welcome-consolidado.component.scss',
})
export class WelcomeConsolidadoComponent {
  createTableRequested = output<void>();

  onCreateTable(): void {
    this.createTableRequested.emit();
  }
}
