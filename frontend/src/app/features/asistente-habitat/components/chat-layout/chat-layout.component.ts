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
import { LoadingStateComponent } from '@shared/components';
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
import {
  ConversacionHistorialService,
  ConversacionResumen,
} from '../../services/conversacion-historial.service';
import { UserService, SelectedProjectService, SupabaseRealtimeService } from '@core/services';
import { ChatHistoryComponent } from '../chat-history/chat-history.component';

@Component({
  selector: 'app-chat-layout',
  imports: [
    ChatHeaderComponent,
    ChatWelcomeComponent,
    ChatInputComponent,
    ChatMessageUserComponent,
    ChatMessageAiComponent,
    ChatHistoryComponent,
    LoadingStateComponent,
  ],
  templateUrl: './chat-layout.component.html',
  styleUrl: './chat-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [sidebarBackdropAnimation, sidebarPanelAnimation],
})
export class ChatLayoutComponent implements AfterViewChecked {
  private readonly asistenteService = inject(AsistenteService);
  private readonly historialService = inject(ConversacionHistorialService);
  private readonly userService = inject(UserService);
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly realtimeService = inject(SupabaseRealtimeService);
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
  isSessionLoading = signal(false);

  // History panel state
  showHistory = signal(false);
  viewingArchived = signal(false);

  // Track if session was already loaded
  private sessionLoaded = false;

  // Track if we need to scroll
  private shouldScrollToBottom = false;

  readonly showConfirmationActions = computed(() => {
    if (this.isLoading() || this.isSessionLoading() || this.showHistory() || this.viewingArchived()) {
      return false;
    }

    const msgs = this.messages();
    if (msgs.length === 0) return false;

    for (let i = msgs.length - 1; i >= 0; i--) {
      const msg = msgs[i];
      if (msg.role !== 'assistant') continue;

      const content = (msg.content || '').toLowerCase();
      return content.includes('confirmas') || content.includes('¿confirmas') || content.includes('confirmación');
    }

    return false;
  });

  // Resize state
  panelWidth = signal(450);
  isResizing = signal(false);
  private readonly MIN_WIDTH = 350;
  private readonly MAX_WIDTH = 900;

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
    this.isSessionLoading.set(true);

    this.asistenteService
      .getSession(userId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => EMPTY),
        finalize(() => {
          this.isSessionLoading.set(false);
          this.sessionLoaded = true;
        }),
      )
      .subscribe((response) => {
        // Evita sobrescribir mensajes nuevos si el usuario empezó a escribir
        // antes de que terminara de cargar la sesión.
        if (
          response.success &&
          response.data.chatHistory.length > 0 &&
          this.messages().length === 0
        ) {
          this.messages.set(response.data.chatHistory);
          this.hasMessages.set(true);
          this.shouldScrollToBottom = true;
        }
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

  onConfirmAction(): void {
    if (this.isLoading()) return;
    this.sendMessage('confirmo');
  }

  onRejectAction(): void {
    if (this.isLoading()) return;
    this.sendMessage('no, cancela esa operación');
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
          this.marcarCambioPendienteSiAplica(response.data.toolsEjecutadas || []);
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

  private marcarCambioPendienteSiAplica(tools: (string | undefined)[]): void {
    const toolsEscritura = new Set([
      'actualizar_campo_beneficiarios',
      'agregar_columna_proyecto',
      'editar_columna_proyecto',
      'eliminar_columna_proyecto',
      'crear_columna_generada',
      'crear_proyecto_desde_excel',
    ]);

    const huboCambio = tools.some((tool) => !!tool && toolsEscritura.has(tool));
    if (huboCambio) {
      this.realtimeService.marcarCambioPendiente('ai_tools', 'UPDATE');
    }
  }

  onNewChat(): void {
    const userId = this.userService.idUser() ?? 'anonymous';
    const currentMessages = this.messages();

    // Archivar conversación actual si tiene mensajes
    if (currentMessages.length > 0) {
      this.historialService
        .archivar(userId, currentMessages)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          catchError(() => EMPTY),
        )
        .subscribe(() => {
          this.clearChat(userId);
        });
    } else {
      this.clearChat(userId);
    }
  }

  private clearChat(userId: string): void {
    this.messages.set([]);
    this.hasMessages.set(false);
    this.showHistory.set(false);
    this.viewingArchived.set(false);

    this.asistenteService
      .clearSession(userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();

    this.sessionLoaded = true;
  }

  onHistoryRequested(): void {
    this.showHistory.set(true);
  }

  onBackFromHistory(): void {
    this.showHistory.set(false);
  }

  onConversationSelected(resumen: ConversacionResumen): void {
    // Si es la conversación activa, simplemente volver al chat
    if (resumen.esActiva) {
      this.showHistory.set(false);
      this.viewingArchived.set(false);
      return;
    }

    this.historialService
      .obtener(resumen.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => EMPTY),
      )
      .subscribe((detalle) => {
        this.messages.set(detalle.mensajes);
        this.hasMessages.set(true);
        this.showHistory.set(false);
        this.viewingArchived.set(true);
        this.shouldScrollToBottom = true;
      });
  }

  onConversationDeleted(id: string): void {
    // Delegado al componente chat-history internamente
  }

  onSettingsRequested(): void {
    // TODO: Implement settings panel/modal
    console.log('Settings requested');
  }

  onResizeStart(event: MouseEvent): void {
    event.preventDefault();
    this.isResizing.set(true);

    const onMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      this.panelWidth.set(
        Math.min(this.MAX_WIDTH, Math.max(this.MIN_WIDTH, newWidth))
      );
    };

    const onMouseUp = () => {
      this.isResizing.set(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  onFileAttached(file: File): void {
    const userId = this.userService.idUser() ?? 'anonymous';

    // Mostrar mensaje del usuario indicando que subió un archivo
    this.messages.update((msgs) => [
      ...msgs,
      { role: 'user', content: `📎 Archivo adjunto: ${file.name}` },
    ]);
    this.hasMessages.set(true);
    this.isLoading.set(true);
    this.shouldScrollToBottom = true;

    // Subir archivo al backend
    this.asistenteService
      .uploadFile(userId, file)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.messages.update((msgs) => [
            ...msgs,
            {
              role: 'assistant',
              content: 'Lo siento, no pude procesar el archivo. Verifica que sea un Excel válido (.xlsx o .xls) y que no supere 10MB.',
            },
          ]);
          this.isLoading.set(false);
          return EMPTY;
        }),
      )
      .subscribe((response) => {
        if (response.success) {
          // Enviar mensaje automático al chat para que la IA analice el archivo
          this.sendMessage(`He subido el archivo Excel "${file.name}". Analízalo por favor.`);
        } else {
          this.messages.update((msgs) => [
            ...msgs,
            {
              role: 'assistant',
              content: response.error || 'Error al procesar el archivo.',
            },
          ]);
          this.isLoading.set(false);
        }
      });
  }
}
