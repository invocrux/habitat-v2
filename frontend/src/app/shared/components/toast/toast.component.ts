import { Component, input, output, computed } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleCheck,
  lucideCircleAlert,
  lucideTriangleAlert,
  lucideInfo,
  lucideX,
} from '@ng-icons/lucide';
import { Toast } from '../../services/toast.service';

@Component({
  selector: 'app-toast',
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
  templateUrl: './toast.component.html',
  styleUrl: './toast.component.scss',
})
export class ToastComponent {
  toast = input.required<Toast>();

  dismissed = output<string>();

  readonly iconConfig = computed(() => {
    const type = this.toast().type;
    const configs = {
      success: { name: 'lucideCircleCheck', color: 'text-emerald-500', bgColor: 'bg-emerald-500' },
      error: { name: 'lucideCircleAlert', color: 'text-red-500', bgColor: 'bg-red-500' },
      warning: { name: 'lucideTriangleAlert', color: 'text-amber-500', bgColor: 'bg-amber-500' },
      info: { name: 'lucideInfo', color: 'text-primary-500', bgColor: 'bg-primary-500' },
    };
    return configs[type];
  });

  readonly progressBarBg = computed(() => {
    const type = this.toast().type;
    const colors = {
      success: 'bg-emerald-500/20',
      error: 'bg-red-500/20',
      warning: 'bg-amber-500/20',
      info: 'bg-primary-500/20',
    };
    return colors[type];
  });

  readonly animationClass = computed(() => {
    return this.toast().isExiting ? 'animate-slide-out-right' : 'animate-slide-in-right';
  });

  onDismiss(): void {
    this.dismissed.emit(this.toast().id);
  }

  onAction(): void {
    const action = this.toast().action;
    if (action) {
      action.callback();
      this.onDismiss();
    }
  }
}
