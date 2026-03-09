import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { TooltipDirective } from '@core/directives';

@Component({
  selector: 'app-chat-input',
  imports: [NgIcon, TooltipDirective, FormsModule],
  templateUrl: './chat-input.component.html',
  styleUrl: './chat-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatInputComponent {
  messageSent = output<string>();
  fileAttached = output<File>();

  message = signal('');

  onSend(): void {
    const text = this.message().trim();
    if (!text) return;

    this.messageSent.emit(text);
    this.message.set('');
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.onSend();
    }
  }

  onAttachClick(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.xlsx,.xls,.csv';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        this.fileAttached.emit(file);
      }
    };
    input.click();
  }
}
