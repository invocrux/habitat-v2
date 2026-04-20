import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChartPie, lucideLayoutGrid, lucideListFilter } from '@ng-icons/lucide';
import { TooltipDirective, TooltipPosition } from '@core/directives';

@Component({
  selector: 'app-icon-button',
  standalone: true,
  imports: [NgIcon, TooltipDirective],
  viewProviders: [provideIcons({ lucideListFilter, lucideLayoutGrid, lucideChartPie })],
  templateUrl: './icon-button.component.html',
  styleUrl: './icon-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconButtonComponent {
  icon = input.required<string>();
  size = input<string>('20');
  tooltip = input<string>('');
  tooltipPosition = input<TooltipPosition>('top');
  clicked = output<void>();

  onClick(): void {
    this.clicked.emit();
  }
}
