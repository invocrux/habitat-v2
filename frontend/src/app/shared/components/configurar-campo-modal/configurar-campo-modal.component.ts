import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideX,
  lucidePlus,
  lucideTrash2,
  lucideCircleAlert,
  lucideCheck,
} from '@ng-icons/lucide';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of } from 'rxjs';

import { backdropAnimation, modalContentAnimation } from '../../animations/modal.animations';
import {
  FasesService,
  PreviewTipoCampoResponse,
} from '../../../features/fases/services/fases.service';
import { Header } from '../../../features/fases/utils';
import { ToastService } from '../../services/toast.service';

type Step = 'select' | 'edit' | 'preview' | 'confirm';

const DATA_TYPES: { value: string; label: string }[] = [
  { value: 'TEXTO', label: 'Texto' },
  { value: 'NUMERO', label: 'Número' },
  { value: 'FECHA', label: 'Fecha' },
  { value: 'BOOLEAN', label: 'Sí / No' },
  { value: 'LIST', label: 'Lista de opciones' },
];

@Component({
  selector: 'app-configurar-campo-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIcon],
  viewProviders: [
    provideIcons({
      lucideX,
      lucidePlus,
      lucideTrash2,
      lucideCircleAlert,
      lucideCheck,
    }),
  ],
  templateUrl: './configurar-campo-modal.component.html',
  styleUrl: './configurar-campo-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [backdropAnimation, modalContentAnimation],
})
export class ConfigurarCampoModalComponent {
  private readonly fasesService = inject(FasesService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  // Inputs
  proyectoId = input.required<string>();
  columns = input.required<Header[]>();

  // Outputs
  saved = output<void>();
  closed = output<void>();

  // Step state
  readonly step = signal<Step>('select');
  readonly steps = [
    { key: 'select' as Step, number: 1, label: 'Campo' },
    { key: 'edit' as Step, number: 2, label: 'Editar' },
    { key: 'preview' as Step, number: 3, label: 'Preview' },
    { key: 'confirm' as Step, number: 4, label: 'Confirmar' },
  ];

  // Step 1 — field selector
  readonly selectedCampoId = signal<string>('');
  readonly selectedCampo = computed(() =>
    this.columns().find((c) => c.id === this.selectedCampoId()) ?? null
  );

  // Step 2 — edit fields
  readonly fieldName = signal('');
  readonly dataType = signal('');
  readonly listOptions = signal<string[]>([]);
  readonly newOptionInput = signal('');

  // Unsaved-changes protection
  private readonly editSnapshot = signal<string | null>(null);

  readonly hasUnsavedChanges = computed(() => {
    const snapshot = this.editSnapshot();
    if (snapshot === null) return false;
    return this.serializeEditState() !== snapshot;
  });

  // Step 3 — preview
  readonly isLoadingPreview = signal(false);
  readonly previewData = signal<PreviewTipoCampoResponse | null>(null);
  readonly previewError = signal<string | null>(null);

  // Step 4 — saving
  readonly isSaving = signal(false);

  readonly dataTypes = DATA_TYPES;

  readonly typeChanged = computed(() => {
    const campo = this.selectedCampo();
    return campo ? campo.dataType !== this.dataType() : false;
  });

  readonly hasIncompatible = computed(() => {
    const p = this.previewData();
    return p ? p.incompatibleCount > 0 : false;
  });

  // ─── Step 1: select ────────────────────────────────────────────────────────

  editableCampos = computed(() =>
    this.columns().filter((c) => !c.esIdentificador)
  );

  selectCampo(campoId: string): void {
    this.selectedCampoId.set(campoId);
  }

  goToEdit(): void {
    const campo = this.selectedCampo();
    if (!campo) return;
    this.fieldName.set(campo.fieldName);
    this.dataType.set(campo.dataType);
    this.listOptions.set(campo.opciones ? [...campo.opciones] : []);
    this.newOptionInput.set('');
    this.editSnapshot.set(this.serializeEditState());
    this.step.set('edit');
  }

  // ─── Step 2: edit ──────────────────────────────────────────────────────────

  setDataType(type: string): void {
    this.dataType.set(type);
    if (type !== 'LIST') {
      this.listOptions.set([]);
    }
  }

  addOption(): void {
    const val = this.newOptionInput().trim();
    if (!val) return;
    const existing = this.listOptions();
    if (existing.some((o) => o.toLowerCase() === val.toLowerCase())) return;
    this.listOptions.set([...existing, val]);
    this.newOptionInput.set('');
  }

  removeOption(index: number): void {
    const opts = [...this.listOptions()];
    opts.splice(index, 1);
    this.listOptions.set(opts);
  }

  get isEditFormValid(): boolean {
    const name = this.fieldName().trim();
    if (!name) return false;
    if (this.dataType() === 'LIST' && this.listOptions().length === 0) return false;
    return true;
  }

  goToPreviewOrConfirm(): void {
    if (this.typeChanged()) {
      this.loadPreview();
    } else {
      this.step.set('confirm');
    }
  }

  // ─── Step 3: preview ───────────────────────────────────────────────────────

  loadPreview(): void {
    this.isLoadingPreview.set(true);
    this.previewData.set(null);
    this.previewError.set(null);
    this.step.set('preview');

    this.fasesService
      .previewTipoCampo(this.proyectoId(), this.selectedCampoId(), {
        nextDataType: this.dataType(),
        listOptions: this.dataType() === 'LIST' ? this.listOptions() : null,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.previewError.set(err?.error?.error ?? 'Error al obtener la vista previa.');
          return of(null);
        }),
        finalize(() => this.isLoadingPreview.set(false)),
      )
      .subscribe((res) => {
        if (res) this.previewData.set(res);
      });
  }

  continueToConfirm(): void {
    this.step.set('confirm');
  }

  // ─── Step 4: confirm ───────────────────────────────────────────────────────

  save(): void {
    this.isSaving.set(true);

    this.fasesService
      .configurarCampo(this.proyectoId(), this.selectedCampoId(), {
        fieldName: this.fieldName().trim(),
        dataType: this.dataType(),
        listOptions: this.dataType() === 'LIST' ? this.listOptions() : null,
        clearIncompatibleValues: this.typeChanged() && this.hasIncompatible(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.toast.error({
            message: err?.error?.error ?? 'Error al guardar el campo.',
          });
          return of(null);
        }),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe((res) => {
        if (res) {
          const msg =
            res.clearedCount > 0
              ? `Campo guardado. ${res.clearedCount} valor(es) incompatible(s) limpiados.`
              : 'Campo guardado exitosamente.';
          this.toast.success({ message: msg });
          this.saved.emit();
        }
      });
  }

  // ─── Navigation ────────────────────────────────────────────────────────────

  back(): void {
    const s = this.step();
    if (s === 'edit') {
      this.editSnapshot.set(null);
      this.step.set('select');
    } else if (s === 'preview') this.step.set('edit');
    else if (s === 'confirm') {
      if (this.typeChanged()) this.step.set('preview');
      else this.step.set('edit');
    }
  }

  close(): void {
    if (this.hasUnsavedChanges()) return;
    this.closed.emit();
  }

  private serializeEditState(): string {
    return JSON.stringify({
      fieldName: this.fieldName(),
      dataType: this.dataType(),
      listOptions: this.listOptions(),
    });
  }

  getDataTypeLabel(value: string): string {
    return DATA_TYPES.find((t) => t.value === value)?.label ?? value;
  }

  get currentStepNumber(): number {
    return this.steps.find((step) => step.key === this.step())?.number ?? 1;
  }

  get progressWidth(): string {
    if (this.steps.length <= 1) return '0%';
    return `${((this.currentStepNumber - 1) / (this.steps.length - 1)) * 100}%`;
  }

  getStepClasses(stepNumber: number): string {
    if (stepNumber < this.currentStepNumber) {
      return 'bg-emerald-500 text-white';
    }
    if (stepNumber === this.currentStepNumber) {
      return 'bg-primary-500 text-white';
    }
    return 'bg-slate-200 text-slate-500';
  }

  getLabelClasses(stepNumber: number): string {
    if (stepNumber < this.currentStepNumber) {
      return 'text-emerald-600 font-semibold';
    }
    if (stepNumber === this.currentStepNumber) {
      return 'text-primary-600 font-semibold';
    }
    return 'text-slate-400';
  }

  isStepCompleted(stepNumber: number): boolean {
    return stepNumber < this.currentStepNumber;
  }
}
