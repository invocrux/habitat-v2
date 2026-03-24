import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize } from 'rxjs';
import { DatePipe } from '@angular/common';
import { NgIcon } from '@ng-icons/core';

import {
  ConversacionHistorialService,
  ConversacionResumen,
} from '../../services/conversacion-historial.service';
import { UserService } from '@core/services';
import { LoadingStateComponent } from '@shared/components';

@Component({
  selector: 'app-chat-history',
  imports: [DatePipe, NgIcon, LoadingStateComponent],
  templateUrl: './chat-history.component.html',
  styleUrl: './chat-history.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatHistoryComponent implements OnInit {
  private readonly historialService = inject(ConversacionHistorialService);
  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  conversationSelected = output<ConversacionResumen>();
  backRequested = output<void>();

  conversations = signal<ConversacionResumen[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadConversations();
  }

  private loadConversations(): void {
    const userId = this.userService.idUser() ?? 'anonymous';
    this.isLoading.set(true);

    this.historialService
      .listar(userId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.isLoading.set(false);
          return EMPTY;
        }),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((data) => {
        this.conversations.set(data);
      });
  }

  onSelect(conversation: ConversacionResumen): void {
    this.conversationSelected.emit(conversation);
  }

  onDelete(event: MouseEvent, id: string): void {
    event.stopPropagation();

    this.historialService
      .eliminar(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => EMPTY),
      )
      .subscribe(() => {
        this.conversations.update((list) => list.filter((c) => c.id !== id));
      });
  }

  onBack(): void {
    this.backRequested.emit();
  }
}
