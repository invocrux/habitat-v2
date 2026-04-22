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
import { ColumnaProyectoExistente } from '../../../features/proyectos/utils';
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

  // Buckets
  listaIzquierda = signal<BucketItem[]>([]);
  basicos = signal<BucketItem[]>([]);
  identificador = signal<BucketItem[]>([]); // max 1
  inicioProyecto = signal<BucketItem[]>([]); // max 1
  finProyecto = signal<BucketItem[]>([]);    // max 1
  etapas = signal<BucketItem[]>([]);

  // Computed: validations
  hasIdentifier = computed(() => this.identificador().length > 0);
  hasInicio = computed(() => this.inicioProyecto().length > 0);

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
    const izquierda: BucketItem[] = [];
    const basicos: BucketItem[] = [];
    const identificador: BucketItem[] = [];
    const inicio: BucketItem[] = [];
    const fin: BucketItem[] = [];
    const etapas: BucketItem[] = [];

    // Sort by orden
    const sorted = [...columns].sort((a, b) => a.orden - b.orden);

    for (const col of sorted) {
      const item: BucketItem = {
        fieldName: col.fieldName,
        columnaId: col.id,
        displayName: col.fieldName,
      };

      if (col.esIdentificador) {
        identificador.push(item);
      } else if (col.esBasico && !col.fase) {
        basicos.push(item);
      } else if (col.definesProcess && col.processType === 'INICIO') {
        inicio.push(item);
      } else if (col.definesProcess && col.processType === 'FIN') {
        fin.push(item);
      } else if (col.definesProcess && col.processType === 'ETAPA') {
        etapas.push(item);
      } else {
        izquierda.push(item);
      }
    }

    // Sort etapas by stageNumber
    const etapasOrdenadas = [...etapas].sort((a, b) => {
      const ca = columns.find(c => c.id === a.columnaId);
      const cb = columns.find(c => c.id === b.columnaId);
      return (ca?.stageNumber ?? 0) - (cb?.stageNumber ?? 0);
    });

    this.listaIzquierda.set(izquierda);
    this.basicos.set(basicos);
    this.identificador.set(identificador);
    this.inicioProyecto.set(inicio);
    this.finProyecto.set(fin);
    this.etapas.set(etapasOrdenadas);
  }

  // ---- DnD Handlers ----

  onDropListaIzquierda(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDrop(event, this.listaIzquierda, null);
  }

  onDropBasicos(event: CdkDragDrop<BucketItem[]>): void {
    this.handleDrop(event, this.basicos, null);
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
    this.handleDrop(event, this.etapas, null);
  }

  private handleDrop(
    event: CdkDragDrop<BucketItem[]>,
    targetSignal: ReturnType<typeof signal<BucketItem[]>>,
    _maxItems: number | null,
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
    if (event.previousContainer === event.container) return; // reorder dentro de bucket 1 ítem no aplica

    const prev = [...event.previousContainer.data];
    const curr = [...targetSignal()];

    // Si el bucket ya tiene un ítem, desplazarlo a lista izquierda
    const displaced = curr.splice(0, curr.length);

    // Mover el item nuevo al bucket
    const [newItem] = prev.splice(event.previousIndex, 1);
    curr.push(newItem);

    this.updateSourceSignal(event.previousContainer.id, prev);
    targetSignal.set(curr);

    // Devolver desplazados a lista izquierda al final, sin pisar el estado actual
    if (displaced.length > 0) {
      this.listaIzquierda.update((actual) => [...actual, ...displaced]);
    }
  }

  private updateSourceSignal(containerId: string, newData: BucketItem[]): void {
    switch (containerId) {
      case 'izquierda':
        this.listaIzquierda.set(newData);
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

    // Orden: básicos → izquierda → identificador → inicio → etapas → fin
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
      });
    }

    for (const item of this.listaIzquierda()) {
      campos.push({
        id: item.columnaId,
        esBasico: false,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        fase: this.fase(),
        orden: orden++,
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
