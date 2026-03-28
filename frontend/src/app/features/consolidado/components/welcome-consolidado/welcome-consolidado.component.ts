import { Component, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { PrimaryButtonComponent } from '@shared/components/primary-button/primary-button.component';

@Component({
  selector: 'app-welcome-consolidado',
  standalone: true,
  imports: [PrimaryButtonComponent, NgIcon],
  templateUrl: './welcome-consolidado.component.html',
  styleUrl: './welcome-consolidado.component.scss',
})
export class WelcomeConsolidadoComponent {
  createTableRequested = output<void>();

  onCreateTable(): void {
    this.createTableRequested.emit();
  }
}
