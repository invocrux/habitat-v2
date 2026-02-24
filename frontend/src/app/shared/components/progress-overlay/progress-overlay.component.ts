import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-progress-overlay',
  imports: [NgIcon],
  templateUrl: './progress-overlay.component.html',
  styleUrl: './progress-overlay.component.scss',
})
export class ProgressOverlayComponent {
  progress = input<number>(0);
  message = input<string>('Procesando...');
  title = input<string>('Procesando');
  icon = input<string>('lucideUpload');
}
