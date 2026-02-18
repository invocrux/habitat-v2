import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';
import { ToastComponent } from '../toast/toast.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [ToastComponent],
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.scss',
})
export class ToastContainerComponent {
  private toastService = inject(ToastService);

  readonly toasts = this.toastService.toasts;

  onDismiss(id: string): void {
    this.toastService.dismiss(id);
  }
}
