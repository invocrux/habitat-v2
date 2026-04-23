import {
  Component,
  input,
  output,
  signal,
  computed,
  inject,
  DestroyRef,
  OnInit,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideGripVertical,
  lucideStar,
  lucideFingerprint,
  lucidePlay,
  lucideSquareCheck,
  lucideList,
  lucideCircleAlert,
  lucideCheck,
} from '@ng-icons/lucide';
import {
  DragDropModule,
  CdkDragDrop,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize } from 'rxjs';
import { ProyectoService, ConfigurarCampoPayload } from '../../../features/proyectos/services/proyecto.service';
import { ColumnaProyectoExistente, SeccionCampo } from '../../../features/proyectos/utils';
import { ErrorHandlerService } from '../../services';
import { LoadingStateComponent } from '../loading-state/loading-state.component';

export interface BucketItem {
  fieldName: string;
  columnaId: string;
  displayName: string;
}

@Component({
  selector: 'app-configurar-proyecto-modal',
  imports: [
    NgIcon,
    DragDropModule,
    LoadingStateComponent,
  ],
  viewProviders: [
    provideIcons({
      lucideGripVertical,
      lucideStar,
      lucideFingerprint,
      lucidePlay,
      lucideSquareCheck,
      lucideList,
      lucideCircleAlert,
      lucideCheck,
    }),
  ],
  templateUrl: './configurar-proyecto-modal.component.html',
  styleUrl: './configurar-proyecto-modal.component.scss',
})
export class ConfigurarProyectoModalComponent implements OnInit {
  private readonly service = inject(ProyectoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly handleError = inject(ErrorHandlerService);

  // Inputs
  proyectoId = input.required<string>();
  fase = input.required<string>();
  /** Si true, el modal no se puede cerrar sin guardar */
  bloqueante = input<boolean>(false);

  // Outputs
  saved = output<void>();
  closed = output<void>();

  // State
  isLoading = signal(false);
  isSaving = signal(false);
  errorMessage = signal<string | null>(null);
  private initialPayloadSnapshot = signal<string | null>(null);

  // Buckets — 7 secciones explícitas
  sinClasificar = signal<BucketItem[]>([]);   // SIN_CLASIFICAR — nunca se renderiza en tabla
  visibleFase   = signal<BucketItem[]>([]);   // VISIBLE_FASE
  basicos       = signal<BucketItem[]>([]);   // VISIBLE_TODAS
  identificador = signal<BucketItem[]>([]);   // IDENTIFICADOR  (max 1)
  inicioProyecto= signal<BucketItem[]>([]);   // INICIO         (max 1)
  finProyecto   = signal<BucketItem[]>([]);   // FIN            (max 1)
  etapas        = signal<BucketItem[]>([]);   // ETAPA

  // Computed: validations
  hasIdentifier = computed(() => this.identificador().length > 0);
  hasInicio     = computed(() => this.inicioProyecto().length > 0);

  validationError = computed(() => {
    if (!this.hasIdentifier()) return 'Debe definir un campo identificador.';
    if (this.etapas().length > 0 && !this.hasInicio()) return 'Las etapas requieren un campo de inicio de proceso.';
    return null;
  });

  hasUnsavedChanges = computed(() => {
    const initial = this.initialPayloadSnapshot();
    if (this.isLoading() || initial === null) return false;
    return this.serializePayload(this.buildPayload()) !== initial;
  });

  canSave = computed(() =>
    this.validationError() === null &&
    this.hasUnsavedChanges() &&
    !this.isSaving() &&
    !this.isLoading(),
  );

  ngOnInit(): void {
    this.loadColumnas();
  }

  private loadColumnas(): void {
    this.isLoading.set(true);

    this.service
      .obtenerColumnasProyecto(this.proyectoId())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.isLoading.set(false);
          return this.handleError.handle(err);
        }),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((response) => {
        this.distribuirColumnas(response.columns);
        this.initialPayloadSnapshot.set(this.serializePayload(this.buildPayload()));
      });
  }

  private distribuirColumnas(columns: ColumnaProyectoExistente[]): void {
    const sinClasificar: BucketItem[] = [];
    const visibleFase:   BucketItem[] = [];
    const basicos:       BucketItem[] = [];
    const identificador: BucketItem[] = [];
    const inicio:        BucketItem[] = [];
    const fin:           BucketItem[] = [];
    const etapas:        BucketItem[] = [];

    const faseActual = this.fase();

    // Sort by orden first
    const sorted = [...columns].sort((a, b) => a.orden - b.orden);

    for (const col of sorted) {
      // Skip columns that belong to a DIFFERENT phase (foreign phase columns are not our concern)
      const isForeignPhase = col.fase !== null && col.fase !== faseActual;
      if (isForeignPhase &&
          col.seccion !== SeccionCampo.VISIBLE_TODAS &&
          col.seccion !== SeccionCampo.IDENTIFICADOR) {
        continue;
      }

      const item: BucketItem = {
        fieldName: col.fieldName,
        columnaId: col.id,
        displayName: col.fieldName,
      };

      switch (col.seccion) {
        case SeccionCampo.VISIBLE_TODAS:
          basicos.push(item);
          break;
        case SeccionCampo.IDENTIFICADOR:
          identificador.push(item);
          break;
        case SeccionCampo.VISIBLE_FASE:
          visibleFase.push(item);
          break;
        case SeccionCampo.INICIO:
          inicio.push(item);
          break;
        case SeccionCampo.FIN:
          fin.push(item);
          break;
        case SeccionCampo.ETAPA:
          etapas.push(item);
          break;
        case SeccionCampo.SIN_CLASIFICAR:
        default:
          sinClasificar.push(item);
          break;
      }
    }

    // Sort etapas by stageNumber
    const etapasOrdenadas = [...etapas].sort((a, b) => {
      const ca = columns.find(c => c.id === a.columnaId);
      const cb = columns.find(c => c.id === b.columnaId);
      return (ca?.stageNumber ?? 0) - (cb?.stageNumber ?? 0);
    });

    this.sinClasificar.set(sinClasificar);
    this.visibleFase.set(visibleFase);
    this.basicos.set(basicos);
    this.identificador.set(identificador);
    this.inicioProyecto.set(inicio);
    this.finProyecto.set(fin);
    this.etapas.set(etapasOrdenadas);
  }

  // ---- DnD Handlers ----

  onDropSinClasificar(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDrop(event, this.sinClasificar);
  }

  onDropVisibleFase(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDrop(event, this.visibleFase);
  }

  onDropBasicos(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDrop(event, this.basicos);
  }

  onDropIdentificador(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDropSingle(event, this.identificador);
  }

  onDropInicio(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDropSingle(event, this.inicioProyecto);
  }

  onDropFin(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDropSingle(event, this.finProyecto);
  }

  onDropEtapas(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDrop(event, this.etapas);
  }

  private handleDrop(
    event: CdkDragDrop<BucketItem[]>,
    targetSignal: ReturnType<typeof signal<BucketItem[]>>,
  ): void {
    if (event.previousContainer === event.container) {
      const arr = [...targetSignal()];
      moveItemInArray(arr, event.previousIndex, event.currentIndex);
      targetSignal.set(arr);
    } else {
      const prev = [...event.previousContainer.data];
      const curr = [...targetSignal()];
      transferArrayItem(prev, curr, event.previousIndex, event.currentIndex);
      this.updateSourceSignal(event.previousContainer.id, prev);
      targetSignal.set(curr);
    }
  }

  private handleDropSingle(
    event: CdkDragDrop<BucketItem[]>,
    targetSignal: ReturnType<typeof signal<BucketItem[]>>,
  ): void {
    if (event.previousContainer === event.container) return;

    const prev = [...event.previousContainer.data];
    const curr = [...targetSignal()];

    // Si el bucket ya tiene un ítem, desplazarlo a sinClasificar
    const displaced = curr.splice(0, curr.length);

    const [newItem] = prev.splice(event.previousIndex, 1);
    curr.push(newItem);

    this.updateSourceSignal(event.previousContainer.id, prev);
    targetSignal.set(curr);

    if (displaced.length > 0) {
      this.sinClasificar.update((actual) => [...actual, ...displaced]);
    }
  }

  private updateSourceSignal(containerId: string, newData: BucketItem[]): void {
    switch (containerId) {
      case 'sin-clasificar':
        this.sinClasificar.set(newData);
        return;
      case 'visible-fase':
        this.visibleFase.set(newData);
        return;
      case 'basicos':
        this.basicos.set(newData);
        return;
      case 'identificador':
        this.identificador.set(newData);
        return;
      case 'inicio':
        this.inicioProyecto.set(newData);
        return;
      case 'fin':
        this.finProyecto.set(newData);
        return;
      case 'etapas':
        this.etapas.set(newData);
        return;
      default:
        return;
    }
  }

  // ---- Save ----
  guardar(): void {
    if (!this.canSave()) return;

    this.isSaving.set(true);
    this.errorMessage.set(null);

    const campos = this.buildPayload();

    this.service
      .configurarCamposFase(this.proyectoId(), this.fase(), campos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.errorMessage.set('Error al guardar la configuración.');
          this.isSaving.set(false);
          return this.handleError.handle(err);
        }),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe(() => {
        this.initialPayloadSnapshot.set(this.serializePayload(campos));
        this.saved.emit();
        if (!this.bloqueante()) {
          this.closed.emit();
        }
      });
  }

  private buildPayload(): ConfigurarCampoPayload[] {
    const campos: ConfigurarCampoPayload[] = [];
    let orden = 0;

    // Render order: VISIBLE_TODAS → VISIBLE_FASE → IDENTIFICADOR → INICIO → ETAPA → FIN → SIN_CLASIFICAR (last, won't render in table)
    for (const item of this.basicos()) {
      campos.push({
        id: item.columnaId,
        esBasico: true,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        fase: null,
        orden: orden++,
        seccion: SeccionCampo.VISIBLE_TODAS,
      });
    }

    for (const item of this.visibleFase()) {
      campos.push({
        id: item.columnaId,
        esBasico: false,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        fase: this.fase(),
        orden: orden++,
        seccion: SeccionCampo.VISIBLE_FASE,
      });
    }

    for (const item of this.identificador()) {
      campos.push({
        id: item.columnaId,
        esBasico: false,
        esIdentificador: true,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        fase: null,
        orden: orden++,
        seccion: SeccionCampo.IDENTIFICADOR,
      });
    }

    for (const item of this.inicioProyecto()) {
      campos.push({
        id: item.columnaId,
        esBasico: false,
        esIdentificador: false,
        definesProcess: true,
        processType: 'INICIO',
        stageNumber: null,
        fase: this.fase(),
        orden: orden++,
        seccion: SeccionCampo.INICIO,
      });
    }

    this.etapas().forEach((item, idx) => {
      campos.push({
        id: item.columnaId,
        esBasico: false,
        esIdentificador: false,
        definesProcess: true,
        processType: 'ETAPA',
        stageNumber: idx + 1,
        fase: this.fase(),
        orden: orden++,
        seccion: SeccionCampo.ETAPA,
      });
    });

    for (const item of this.finProyecto()) {
      campos.push({
        id: item.columnaId,
        esBasico: false,
        esIdentificador: false,
        definesProcess: true,
        processType: 'FIN',
        stageNumber: null,
        fase: this.fase(),
        orden: orden++,
        seccion: SeccionCampo.FIN,
      });
    }

    for (const item of this.sinClasificar()) {
      campos.push({
        id: item.columnaId,
        esBasico: false,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        fase: this.fase(),
        orden: orden++,
        seccion: SeccionCampo.SIN_CLASIFICAR,
      });
    }

    return campos;
  }

  private serializePayload(payload: ConfigurarCampoPayload[]): string {
    return JSON.stringify(payload);
  }

  cerrarDesdeBackdrop(): void {
    if (this.hasUnsavedChanges()) return;
    this.cerrar();
  }

  cerrar(): void {
    if (!this.bloqueante()) {
      this.closed.emit();
    }
  }
}
