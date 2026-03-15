import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, EMPTY } from 'rxjs';

import {
  sidebarBackdropAnimation,
  sidebarPanelAnimation,
} from '@shared/animations';
import { ChatHeaderComponent } from '../chat-header/chat-header.component';
import { ChatWelcomeComponent } from '../chat-welcome/chat-welcome.component';
import { ChatInputComponent } from '../chat-input/chat-input.component';
import { ChatMessageUserComponent } from '../chat-message-user/chat-message-user.component';
import { ChatMessageAiComponent } from '../chat-message-ai/chat-message-ai.component';
import {
  AsistenteService,
  ChatContext,
  ChatMessage,
} from '../../services/asistente.service';
import { UserService, SelectedProjectService } from '@core/services';

@Component({
  selector: 'app-chat-layout',
  imports: [
    ChatHeaderComponent,
    ChatWelcomeComponent,
    ChatInputComponent,
    ChatMessageUserComponent,
    ChatMessageAiComponent,
  ],
  templateUrl: './chat-layout.component.html',
  styleUrl: './chat-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [sidebarBackdropAnimation, sidebarPanelAnimation],
})
export class ChatLayoutComponent implements AfterViewChecked {
  private readonly asistenteService = inject(AsistenteService);
  private readonly userService = inject(UserService);
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly destroyRef = inject(DestroyRef);

  isOpen = input<boolean>(false);
  closed = output<void>();

  // Reference to messages container for auto-scroll
  private readonly messagesContainer = viewChild<ElementRef<HTMLDivElement>>('messagesContainer');

  // Messages array
  messages = signal<ChatMessage[]>([]);

  // Track if there are messages (for showing welcome vs messages)
  hasMessages = signal(false);

  // Loading state
  isLoading = signal(false);

  // Track if session was already loaded
  private sessionLoaded = false;

  // Track if we need to scroll
  private shouldScrollToBottom = false;

  // Contexto automático desde el servicio de proyecto seleccionado
  private contexto = computed<ChatContext | undefined>(() => {
    const proyecto = this.selectedProjectService.selectedProject();
    if (!proyecto) return undefined;

    return {
      proyectoId: proyecto.id,
      proyectoNombre: proyecto.nombre,
    };
  });

  constructor() {
    // Cargar historial cuando se abre el chat
    effect(() => {
      if (this.isOpen() && !this.sessionLoaded) {
        this.loadSession();
      }
    });
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  private scrollToBottom(): void {
    const container = this.messagesContainer()?.nativeElement;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  private loadSession(): void {
    const userId = this.userService.idUser() ?? 'anonymous';

    this.asistenteService
      .getSession(userId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => EMPTY)
      )
      .subscribe((response) => {
        if (response.success && response.data.chatHistory.length > 0) {
          this.messages.set(response.data.chatHistory);
          this.hasMessages.set(true);
          this.shouldScrollToBottom = true;
        }
        this.sessionLoaded = true;
      });
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('chat-backdrop')) {
      this.closed.emit();
    }
  }

  onClose(): void {
    this.closed.emit();
  }

  onIdeaClicked(idea: string): void {
    this.sendMessage(idea);
  }

  onMessageSent(message: string): void {
    this.sendMessage(message);
  }

  private sendMessage(message: string): void {
    // Add user message
    this.messages.update((msgs) => [...msgs, { role: 'user', content: message }]);
    this.hasMessages.set(true);
    this.isLoading.set(true);
    this.shouldScrollToBottom = true;

    // Get user ID from user service
    const userId = this.userService.idUser() ?? 'anonymous';

    // Enviar mensaje con contexto del proyecto seleccionado
    this.asistenteService
      .sendMessage(userId, message, this.contexto())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.messages.update((msgs) => [
            ...msgs,
            {
              role: 'assistant',
              content: 'Lo siento, no pude conectar con el servidor. Intenta de nuevo.',
            },
          ]);
          return EMPTY;
        }),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe((response) => {
        if (response.success && response.data) {
          this.messages.update((msgs) => [
            ...msgs,
            { role: 'assistant', content: response.data!.respuesta },
          ]);
        } else {
          this.messages.update((msgs) => [
            ...msgs,
            {
              role: 'assistant',
              content: 'Lo siento, ocurrió un error al procesar tu mensaje.',
            },
          ]);
        }
        this.shouldScrollToBottom = true;
      });
  }

  onNewChat(): void {
    // Limpiar UI local
    this.messages.set([]);
    this.hasMessages.set(false);

    // Limpiar sesión en el backend
    const userId = this.userService.idUser() ?? 'anonymous';
    this.asistenteService
      .clearSession(userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();

    // Permitir recargar sesión si se cierra y abre el chat
    this.sessionLoaded = true; // Mantener true para no recargar una sesión vacía
  }

  onHistoryRequested(): void {
    // TODO: Implement history panel/modal
    console.log('History requested');
  }

  onSettingsRequested(): void {
    // TODO: Implement settings panel/modal
    console.log('Settings requested');
  }

  onFileAttached(file: File): void {
    // TODO: Handle file attachment
    console.log('File attached:', file.name);
  }
}
