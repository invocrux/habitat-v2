import { Component, input } from '@angular/core';

interface Badge {
  text: string;
  className: string; // Full Tailwind classes (e.g., 'text-emerald-600 bg-emerald-50')
}

@Component({
  selector: 'app-metric-card',
  imports: [],
  templateUrl: './metric-card.component.html',
  styleUrl: './metric-card.component.scss'
})
export class MetricCardComponent {
  label = input.required<string>();
  value = input.required<string | number>();
  badge = input<Badge | null>(null);
}
