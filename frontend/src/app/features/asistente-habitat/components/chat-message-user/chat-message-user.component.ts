import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { UserService } from '@core/services';

@Component({
  selector: 'app-chat-message-user',
  imports: [],
  templateUrl: './chat-message-user.component.html',
  styleUrl: './chat-message-user.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatMessageUserComponent {
  private readonly userService = inject(UserService);

  message = input.required<string>();

  readonly photoUrl = this.userService.photoUrl;

  readonly initials = computed(() => {
    const user = this.userService.user();
    if (!user) return '';
    const first = user.nombre?.charAt(0) ?? '';
    const last = user.apellido?.charAt(0) ?? '';
    return (first + last).toUpperCase();
  });
}
