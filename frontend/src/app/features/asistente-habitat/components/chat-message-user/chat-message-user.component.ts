import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-chat-message-user',
  imports: [],
  templateUrl: './chat-message-user.component.html',
  styleUrl: './chat-message-user.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatMessageUserComponent {
  message = input.required<string>();
}
