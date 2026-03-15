import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { MarkdownPipe } from 'ngx-markdown';

@Component({
  selector: 'app-chat-message-ai',
  imports: [AsyncPipe, MarkdownPipe],
  templateUrl: './chat-message-ai.component.html',
  styleUrl: './chat-message-ai.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatMessageAiComponent {
  message = input.required<string>();

  normalizedMessage = computed(() => this.message() || '');
}
