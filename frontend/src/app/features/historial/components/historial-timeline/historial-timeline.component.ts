import {
  Component,
  input,
  output,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideHistory, lucideChevronDown } from '@ng-icons/lucide';
import { AuditEventoItem, AuditSubjectMeta } from '../../services/historial.service';
import { HistorialEventCardComponent } from '../historial-event-card/historial-event-card.component';

@Component({
  selector: 'app-historial-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, HistorialEventCardComponent],
  viewProviders: [provideIcons({ lucideHistory, lucideChevronDown })],
  template: `
    <div class="flex flex-col h-full overflow-hidden">
      <!-- Header -->
      <div class="px-6 py-4 border-b border-gray-200 shrink-0">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideHistory" size="20" class="text-gray-500"></ng-icon>
          <div>
            <h1 class="text-base font-semibold text-gray-800">Historial de Cambios</h1>
            @if (subject()) {
              <p class="text-xs text-gray-500">
                {{ subject()!.displayName || 'Beneficiario' }}
                @if (subject()!.identifier) { · {{ subject()!.identifier }} }
                @if (subject()!.isDeleted) {
                  <span class="ml-1 text-red-500">(Eliminado)</span>
                }
              </p>
            } @else {
              <p class="text-xs text-gray-500">Auditoría de beneficiarios</p>
            }
          </div>
        </div>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto px-6 py-6">
        @if (loading()) {
          <div class="flex items-center justify-center py-16">
            <span class="text-sm text-gray-400">Cargando historial...</span>
          </div>
        } @else if (!subject()) {
          <!-- No subject selected -->
          <div class="flex flex-col items-center justify-center py-16 text-center">
            <ng-icon name="lucideHistory" size="48" class="text-gray-200 mb-4"></ng-icon>
            <p class="text-gray-500 font-medium">Seleccioná un beneficiario</p>
            <p class="text-sm text-gray-400 mt-1">
              Elegí un beneficiario de la lista para ver su historial.
            </p>
          </div>
        } @else if (eventos().length === 0) {
          <!-- No history -->
          <div class="flex flex-col items-center justify-center py-16 text-center">
            <ng-icon name="lucideHistory" size="48" class="text-gray-200 mb-4"></ng-icon>
            <p class="text-gray-500 font-medium">Sin registros</p>
            <p class="text-sm text-gray-400 mt-1">
              Este beneficiario no tiene historial disponible.
            </p>
          </div>
        } @else {
          <!-- Timeline -->
          @for (evento of eventos(); track evento.id) {
            <app-historial-event-card [evento]="evento" />
          }

          <!-- Load more CTA -->
          @if (nextCursor()) {
            <div class="flex justify-center pt-2 pb-6">
              <button
                class="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800 font-medium py-2 px-4 rounded-lg hover:bg-primary-50 transition-colors"
                (click)="cargarMas.emit()"
                [disabled]="loadingMore()"
              >
                @if (loadingMore()) {
                  <span>Cargando...</span>
                } @else {
                  <ng-icon name="lucideChevronDown" size="16"></ng-icon>
                  <span>Cargar registros anteriores</span>
                }
              </button>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class HistorialTimelineComponent {
  readonly subject = input<AuditSubjectMeta | null>(null);
  readonly eventos = input<AuditEventoItem[]>([]);
  readonly loading = input(false);
  readonly loadingMore = input(false);
  readonly nextCursor = input<string | null>(null);

  readonly cargarMas = output<void>();
}
