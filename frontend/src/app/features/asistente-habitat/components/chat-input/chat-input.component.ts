import { ChangeDetectionStrategy, Component, computed, ElementRef, output, signal, viewChild } from '@angular/core';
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
  
  private readonly textareaRef = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');

  readonly hasText = computed(() => this.message().trim().length > 0);

  onSend(): void {
    const text = this.message().trim();
    if (!text) return;

    this.messageSent.emit(text);
    this.message.set('');
    this.resetTextareaHeight();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.onSend();
    }
  }

  onInput(): void {
    this.autoResize();
  }

  private autoResize(): void {
    const textarea = this.textareaRef()?.nativeElement;
    if (!textarea) return;
    
    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = 'auto';
    // Set to scrollHeight but cap at max
    const maxHeight = 120; // ~5 lines
    textarea.style.height = Math.min(textarea.scrollHeight, maxHeight) + 'px';
  }

  private resetTextareaHeight(): void {
    const textarea = this.textareaRef()?.nativeElement;
    if (textarea) {
      textarea.style.height = 'auto';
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
