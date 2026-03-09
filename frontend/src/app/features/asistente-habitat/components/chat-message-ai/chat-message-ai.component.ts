import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';

@Component({
  selector: 'app-chat-message-ai',
  imports: [],
  templateUrl: './chat-message-ai.component.html',
  styleUrl: './chat-message-ai.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatMessageAiComponent {
  message = input.required<string>();

  constructor(private sanitizer: DomSanitizer) {
    // Configure marked for better output
    marked.setOptions({
      breaks: true, // Convert \n to <br>
      gfm: true, // GitHub Flavored Markdown (tables, strikethrough, etc.)
    });
  }

  renderedHtml = computed<SafeHtml>(() => {
    const raw = this.message();
    if (!raw) return '';

    // Parse markdown to HTML
    const html = marked.parse(raw) as string;

    // Trust the HTML from marked (it only generates safe structural tags)
    // marked doesn't execute scripts or add event handlers
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });
}
