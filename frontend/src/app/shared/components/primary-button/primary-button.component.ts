import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-primary-button',
  standalone: true,
  imports: [NgIcon],
  templateUrl: './primary-button.component.html',
  styleUrl: './primary-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrimaryButtonComponent {
  label = input.required<string>();
  icon = input<string>('lucidePlus');
  iconSize = input<string>('18');
  clicked = output<void>();

  onClick(): void {
    this.clicked.emit();
  }
}
