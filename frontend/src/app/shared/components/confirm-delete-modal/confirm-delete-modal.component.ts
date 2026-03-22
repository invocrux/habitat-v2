import { Component, input, output, signal, effect } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { backdropAnimation, modalContentAnimation } from '../../animations';

@Component({
  selector: 'app-confirm-delete-modal',
  imports: [NgIcon],
  templateUrl: './confirm-delete-modal.component.html',
  styleUrl: './confirm-delete-modal.component.scss',
  animations: [backdropAnimation, modalContentAnimation],
})
export class ConfirmDeleteModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly columnName = input<string>('');
  readonly isDeleting = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  onConfirm(): void {
    if (this.isDeleting()) return;
    this.confirmed.emit();
  }

  onCancel(): void {
    if (this.isDeleting()) return;
    this.cancelled.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (this.isDeleting()) return;
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.onCancel();
    }
  }
}
