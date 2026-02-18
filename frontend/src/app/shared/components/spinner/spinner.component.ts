import { Component, input, computed } from '@angular/core';

type SpinnerSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-spinner',
  standalone: true,
  templateUrl: './spinner.component.html',
  styleUrl: './spinner.component.scss',
})
export class SpinnerComponent {
  size = input<SpinnerSize>('md');

  readonly sizeClasses = computed(() => {
    const sizes: Record<SpinnerSize, string> = {
      sm: 'w-4 h-4 border-2',
      md: 'w-8 h-8 border-3',
      lg: 'w-12 h-12 border-4',
    };
    return sizes[this.size()];
  });
}
