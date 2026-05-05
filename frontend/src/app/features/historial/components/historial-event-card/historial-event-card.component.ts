import {
  Component,
  input,
  ChangeDetectionStrategy,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideFilePlus2,
  lucidePencil,
  lucideArrowRightLeft,
  lucideTrash2,
  lucideUpload,
  lucideUser,
} from '@ng-icons/lucide';
import { AuditEventoItem, AuditCambio } from '../../services/historial.service';

const EVENT_CONFIG: Record<string, { icon: string; label: string; colorClass: string }> = {
  CREACION:     { icon: 'lucideFilePlus2',      label: 'Creación',        colorClass: 'text-emerald-600 bg-emerald-50' },
  EDICION_CAMPO:{ icon: 'lucidePencil',         label: 'Edición de campo',colorClass: 'text-blue-600 bg-blue-50' },
  CAMBIO_FASE:  { icon: 'lucideArrowRightLeft', label: 'Cambio de fase',  colorClass: 'text-purple-600 bg-purple-50' },
  ELIMINACION:  { icon: 'lucideTrash2',         label: 'Eliminación',     colorClass: 'text-red-600 bg-red-50' },
  IMPORTACION:  { icon: 'lucideUpload',         label: 'Importación',     colorClass: 'text-amber-600 bg-amber-50' },
};

@Component({
  selector: 'app-historial-event-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, NgIcon],
  viewProviders: [provideIcons({
    lucideFilePlus2,
    lucidePencil,
    lucideArrowRightLeft,
    lucideTrash2,
    lucideUpload,
    lucideUser,
  })],
  template: `
    <div class="flex gap-3">
      <!-- Timeline dot + line -->
      <div class="flex flex-col items-center">
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          [class]="eventConfig().colorClass"
        >
          <ng-icon [name]="eventConfig().icon" size="16"></ng-icon>
        </div>
        <div class="w-px flex-1 bg-gray-200 mt-1"></div>
      </div>

      <!-- Card body -->
      <div class="flex-1 bg-white border border-gray-200 rounded-lg p-4 mb-4 shadow-sm">
        <!-- Header -->
        <div class="flex items-start justify-between gap-2 mb-1">
          <span class="text-sm font-semibold text-gray-800">{{ eventConfig().label }}</span>
          <span class="text-xs text-gray-400 shrink-0">
            {{ evento().createdAt | date:'dd/MM/yyyy HH:mm' }}
          </span>
        </div>

        <!-- Summary -->
        <p class="text-sm text-gray-600 mb-2">{{ evento().summary }}</p>

        <!-- Actor -->
        @if (evento().actorNombre) {
          <div class="flex items-center gap-1 text-xs text-gray-500 mb-2">
            <ng-icon name="lucideUser" size="12"></ng-icon>
            <span>{{ evento().actorNombre }}</span>
            @if (evento().actorRol) {
              <span class="text-gray-400">· {{ evento().actorRol }}</span>
            }
          </div>
        }

        <!-- Changes -->
        @if (evento().changes && evento().changes!.length > 0) {
          <div class="mt-2 space-y-1">
            @for (change of evento().changes!; track change.fieldKey) {
              <div class="text-xs bg-gray-50 rounded p-2">
                <span class="font-medium text-gray-700">{{ change.fieldLabel || change.fieldKey }}</span>
                <div class="flex items-center gap-2 mt-0.5">
                  @if (change.before !== null) {
                    <span class="line-through text-red-500">{{ change.before || '—' }}</span>
                    <span class="text-gray-400">→</span>
                  }
                  <span class="text-green-600">{{ change.after || '—' }}</span>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class HistorialEventCardComponent {
  readonly evento = input.required<AuditEventoItem>();

  eventConfig() {
    return EVENT_CONFIG[this.evento().eventType] ?? {
      icon: 'lucidePencil',
      label: this.evento().eventType,
      colorClass: 'text-gray-600 bg-gray-100',
    };
  }
}
