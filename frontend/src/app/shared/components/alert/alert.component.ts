import { Component, input, output, computed } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleCheck,
  lucideCircleAlert,
  lucideTriangleAlert,
  lucideInfo,
  lucideX,
} from '@ng-icons/lucide';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

@Component({
  selector: 'app-alert',
  standalone: true,
  imports: [NgIcon],
  viewProviders: [
    provideIcons({
      lucideCircleCheck,
      lucideCircleAlert,
      lucideTriangleAlert,
      lucideInfo,
      lucideX,
    }),
  ],
  templateUrl: './alert.component.html',
  styleUrl: './alert.component.scss',
})
export class AlertComponent {
  type = input<AlertType>('info');
  title = input<string>();
  message = input.required<string>();
  dismissible = input<boolean>(false);

  dismissed = output<void>();

  readonly config = computed(() => {
    const configs: Record<AlertType, { icon: string; iconColor: string; bgColor: string; borderColor: string; textColor: string }> = {
      success: {
        icon: 'lucideCircleCheck',
        iconColor: 'text-emerald-500',
        bgColor: 'bg-emerald-50',
        borderColor: 'border-emerald-200',
        textColor: 'text-emerald-700',
      },
      error: {
        icon: 'lucideCircleAlert',
        iconColor: 'text-red-500',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-700',
      },
      warning: {
        icon: 'lucideTriangleAlert',
        iconColor: 'text-amber-500',
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-200',
        textColor: 'text-amber-700',
      },
      info: {
        icon: 'lucideInfo',
        iconColor: 'text-primary-500',
        bgColor: 'bg-primary-50',
        borderColor: 'border-primary-200',
        textColor: 'text-primary-700',
      },
    };
    return configs[this.type()];
  });

  onDismiss(): void {
    this.dismissed.emit();
  }
}
