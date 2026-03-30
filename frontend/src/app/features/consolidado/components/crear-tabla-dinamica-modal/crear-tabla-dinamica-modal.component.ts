import { DestroyRef, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, Validators } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { CdkDragDrop, CdkDrag, CdkDropList, CdkDragHandle, CdkDragPlaceholder, moveItemInArray } from '@angular/cdk/drag-drop';
import { backdropAnimation, modalContentAnimation } from '@shared/animations/modal.animations';
import { ModalFooterComponent } from '@shared/components/modal-footer/modal-footer.component';
import { ModalHeaderComponent } from '@shared/components/modal-header/modal-header.component';
import { LoadingStateComponent } from '@shared/components/loading-state/loading-state.component';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';
import { SelectedProjectService } from '@core/services/selected-project.service';
import {
  ColumnaProyectoResponse,
  FasesService,
} from '@features/fases/services/fases.service';
import { EMPTY, catchError, finalize } from 'rxjs';

interface AvailableColumn {
  id: string;
  label: string;
}

interface AvailableGroup {
  key: string;
  label: string;
  icon: string;
  columns: AvailableColumn[];
}

interface SelectedColumn {
  id: string;
  label: string;
  fase: string;
}

export interface CreateTablePayload {
  tableName: string;
  selectedColumns: SelectedColumn[];
  autoCharts: boolean;
}

@Component({
  selector: 'app-crear-tabla-dinamica-modal',
  standalone: true,
  imports: [NgIcon, ModalHeaderComponent, ModalFooterComponent, LoadingStateComponent, FormFieldComponent, CdkDropList, CdkDrag, CdkDragHandle, CdkDragPlaceholder],
  templateUrl: './crear-tabla-dinamica-modal.component.html',
  styleUrl: './crear-tabla-dinamica-modal.component.scss',
  animations: [backdropAnimation, modalContentAnimation],
})
export class CrearTablaDinamicaModalComponent {
  private readonly fasesService = inject(FasesService);
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly destroyRef = inject(DestroyRef);

  isOpen = input<boolean>(false);
  isSaving = input<boolean>(false);

  closed = output<void>();
  confirmed = output<CreateTablePayload>();

  // --- Name ---
  readonly nameControl = new FormControl('', [Validators.required, Validators.minLength(3)]);
  readonly tableName = signal('');
  readonly isNameValid = signal(false);

  // --- Search ---
  readonly isSearchOpen = signal(false);
  readonly searchTerm = signal('');

  // --- Collapse ---
  readonly collapsedGroups = signal<Set<string>>(new Set());

  // --- Core state ---
  readonly autoCharts = signal(true);
  readonly isLoading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly availableGroups = signal<AvailableGroup[]>([]);
  readonly selectedColumns = signal<SelectedColumn[]>([]);

  readonly selectedCount = computed(() => this.selectedColumns().length);

  readonly isFormValid = computed(() => this.isNameValid() && this.selectedCount() > 0);

  readonly selectedIds = computed(() => new Set(this.selectedColumns().map((item) => item.id)));

  // --- Filtered groups (search) ---
  readonly filteredGroups = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const groups = this.availableGroups();

    if (!term) return groups;

    return groups
      .map((group) => ({
        ...group,
        columns: group.columns.filter((col) => col.label.toLowerCase().includes(term)),
      }))
      .filter((group) => group.columns.length > 0);
  });

  constructor() {
    this.nameControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => {
        this.tableName.set(value ?? '');
        this.isNameValid.set(this.nameControl.valid);
      });

    effect(() => {
      const isOpen = this.isOpen();
      const projectId = this.selectedProjectService.projectId();

      if (!isOpen) {
        return;
      }

      if (!projectId) {
        this.availableGroups.set([]);
        this.selectedColumns.set([]);
        this.loadError.set('No hay proyecto seleccionado. Selecciona un proyecto para continuar.');
        return;
      }

      this.resetModal();
      this.loadColumns(projectId);
    });
  }

  isColumnSelected(columnId: string): boolean {
    return this.selectedIds().has(columnId);
  }

  addColumn(group: AvailableGroup, column: AvailableColumn): void {
    if (this.isColumnSelected(column.id)) return;
    this.selectedColumns.update((current) => [
      ...current,
      { id: column.id, label: column.label, fase: group.key },
    ]);
  }

  removeColumn(columnId: string): void {
    this.selectedColumns.update((current) => current.filter((item) => item.id !== columnId));
  }

  toggleAutoCharts(): void {
    this.autoCharts.update((value) => !value);
  }

  // --- Search ---
  toggleSearch(): void {
    this.isSearchOpen.update((v) => !v);
    if (!this.isSearchOpen()) {
      this.searchTerm.set('');
    }
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
  }

  // --- Collapse ---
  isGroupCollapsed(key: string): boolean {
    return this.collapsedGroups().has(key);
  }

  toggleGroup(key: string): void {
    this.collapsedGroups.update((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  // --- Drag & Drop ---
  onDrop(event: CdkDragDrop<SelectedColumn[]>): void {
    this.selectedColumns.update((current) => {
      const reordered = [...current];
      moveItemInArray(reordered, event.previousIndex, event.currentIndex);
      return reordered;
    });
  }

  // --- Actions ---
  onClose(): void {
    this.closed.emit();
  }

  onConfirm(): void {
    if (!this.isFormValid()) return;
    this.confirmed.emit({
      tableName: this.tableName().trim(),
      selectedColumns: this.selectedColumns(),
      autoCharts: this.autoCharts(),
    });
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.onClose();
    }
  }

  private resetModal(): void {
    this.nameControl.reset('');
    this.selectedColumns.set([]);
    this.searchTerm.set('');
    this.isSearchOpen.set(false);
    this.collapsedGroups.set(new Set());
    this.autoCharts.set(true);
  }

  private loadColumns(projectId: string): void {
    this.isLoading.set(true);
    this.loadError.set(null);

    this.fasesService
      .obtenerColumnasProyecto(projectId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.availableGroups.set([]);
          this.selectedColumns.set([]);
          this.loadError.set(error?.error?.error ?? 'No se pudieron cargar las columnas del proyecto.');
          return EMPTY;
        }),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((response) => {
        const groups = this.buildGroups(response.columns);
        this.availableGroups.set(groups);
      });
  }

  private buildGroups(columns: ColumnaProyectoResponse[]): AvailableGroup[] {
    const map = new Map<string, AvailableGroup>();

    const sortedColumns = [...columns]
      .filter((column) => !column.esIdentificador)
      .sort((a, b) => a.orden - b.orden);

    for (const column of sortedColumns) {
      const key = column.fase ?? 'FORMULACION';
      const meta = this.getGroupMeta(key);

      if (!map.has(key)) {
        map.set(key, {
          key,
          label: meta.label,
          icon: meta.icon,
          columns: [],
        });
      }

      map.get(key)!.columns.push({
        id: column.id,
        label: column.fieldName,
      });
    }

    const PHASE_ORDER = ['FORMULACION', 'EJECUCION', 'FACTURACION', 'RECHAZADO', 'RECHAZADOS'];
    return Array.from(map.values()).sort((a, b) => {
      const orderA = PHASE_ORDER.indexOf(a.key.toUpperCase());
      const orderB = PHASE_ORDER.indexOf(b.key.toUpperCase());
      return (orderA === -1 ? Infinity : orderA) - (orderB === -1 ? Infinity : orderB);
    });
  }

  private getGroupMeta(
    fase: string,
  ): { label: string; icon: string } {
    const normalized = fase.toUpperCase();

    switch (normalized) {
      case 'FORMULACION':
        return { label: 'Formulacion', icon: 'lucidePencilRuler' };
      case 'EJECUCION':
        return { label: 'Ejecucion', icon: 'lucideHardHat' };
      case 'FACTURACION':
        return { label: 'Facturacion', icon: 'lucideReceipt' };
      case 'RECHAZADO':
      case 'RECHAZADOS':
        return { label: 'Rechazados', icon: 'lucideBan' };
      default:
        return { label: 'Generales', icon: 'lucideLayoutList' };
    }
  }
}
