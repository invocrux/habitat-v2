import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { TooltipDirective } from '@core/directives';

@Component({
  selector: 'app-chat-header',
  imports: [NgIcon, TooltipDirective],
  templateUrl: './chat-header.component.html',
  styleUrl: './chat-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatHeaderComponent {
  /** Emits when user clicks "New Chat" */
  newChat = output<void>();

  /** Emits when user clicks "History" */
  historyRequested = output<void>();

  /** Emits when user clicks "Settings" */
  settingsRequested = output<void>();

  /** Emits when user clicks "Close" */
  closed = output<void>();

  onNewChat(): void {
    this.newChat.emit();
  }

  onHistory(): void {
    this.historyRequested.emit();
  }

  onSettings(): void {
    this.settingsRequested.emit();
  }

  onClose(): void {
    this.closed.emit();
  }
}
