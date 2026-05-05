import {
  Component,
  input,
  output,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideSearch,
  lucideTrash2,
  lucideUser,
} from '@ng-icons/lucide';
import { AuditSubjectItem } from '../../services/historial.service';

@Component({
  selector: 'app-historial-sidebar-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideSearch, lucideTrash2, lucideUser })],
  template: `
    <div class="flex flex-col h-full border-r border-gray-200 bg-white w-72 shrink-0">
      <!-- Header -->
      <div class="p-4 border-b border-gray-200">
        <h2 class="text-sm font-semibold text-gray-700 mb-3">Beneficiarios</h2>
        <!-- Search -->
        <div class="relative">
          <ng-icon
            name="lucideSearch"
            size="14"
            class="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
          ></ng-icon>
          <input
            type="text"
            class="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="Buscar beneficiario..."
            [value]="searchTerm()"
            (input)="onSearch($event)"
          />
        </div>
      </div>

      <!-- List -->
      <div class="flex-1 overflow-y-auto">
        @if (loading()) {
          <div class="flex items-center justify-center py-12">
            <span class="text-sm text-gray-400">Cargando...</span>
          </div>
        } @else if (items().length === 0) {
          <div class="flex flex-col items-center justify-center py-12 px-4 text-center">
            <ng-icon name="lucideUser" size="32" class="text-gray-300 mb-2"></ng-icon>
            <p class="text-sm text-gray-400">Sin beneficiarios</p>
          </div>
        } @else {
          @for (item of items(); track item.auditSubjectId) {
            <button
              class="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 transition-colors"
              [class.bg-primary-50]="selectedId() === item.auditSubjectId"
              [class.border-l-2]="selectedId() === item.auditSubjectId"
              [class.border-l-primary-500]="selectedId() === item.auditSubjectId"
              (click)="selectItem(item)"
            >
              <!-- Avatar -->
              <div
                class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                [class.bg-gray-200]="!item.isDeleted"
                [class.text-gray-600]="!item.isDeleted"
                [class.bg-red-100]="item.isDeleted"
                [class.text-red-500]="item.isDeleted"
              >
                {{ item.initials || '?' }}
              </div>

              <!-- Info -->
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-gray-800 truncate">
                  {{ item.displayName || 'Sin nombre' }}
                </p>
                @if (item.identifier) {
                  <p class="text-xs text-gray-500 truncate">{{ item.identifier }}</p>
                }
              </div>

              <!-- Deleted badge -->
              @if (item.isDeleted) {
                <span class="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded shrink-0">
                  Eliminado
                </span>
              }
            </button>
          }

          <!-- Load more -->
          @if (nextCursor()) {
            <button
              class="w-full py-3 text-sm text-primary-600 hover:text-primary-800 font-medium"
              (click)="loadMore.emit()"
            >
              Cargar más
            </button>
          }
        }
      </div>
    </div>
  `,
})
export class HistorialSidebarListComponent {
  readonly items = input.required<AuditSubjectItem[]>();
  readonly loading = input(false);
  readonly selectedId = input<string | null>(null);
  readonly nextCursor = input<string | null>(null);

  readonly selected = output<AuditSubjectItem>();
  readonly searchChange = output<string>();
  readonly loadMore = output<void>();

  readonly searchTerm = signal('');

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
    this.searchChange.emit(value);
  }

  selectItem(item: AuditSubjectItem): void {
    this.selected.emit(item);
  }
}
