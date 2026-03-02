import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

export interface BreadcrumbItem {
  label: string;
  route?: string;
}

@Component({
  selector: 'app-page-title',
  standalone: true,
  imports: [RouterLink, NgIcon],
  templateUrl: './page-title.component.html',
  styleUrl: './page-title.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageTitleComponent {
  /** Breadcrumb navigation items */
  breadcrumbs = input<BreadcrumbItem[]>([]);

  /** Page title */
  title = input.required<string>();

  /** Page subtitle/description */
  subtitle = input<string>('');
}
