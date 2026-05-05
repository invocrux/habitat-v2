import {
  Component,
  OnInit,
  signal,
  computed,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert } from '@ng-icons/lucide';
import { debounceTime, Subject, switchMap, of } from 'rxjs';
import { SelectedProjectService } from '../../../../core/services/selected-project.service';
import {
  HistorialService,
  AuditSubjectItem,
  AuditEventoItem,
  AuditSubjectMeta,
} from '../../services/historial.service';
import { HistorialSidebarListComponent } from '../../components/historial-sidebar-list/historial-sidebar-list.component';
import { HistorialTimelineComponent } from '../../components/historial-timeline/historial-timeline.component';

@Component({
  selector: 'app-historial-cambios-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, HistorialSidebarListComponent, HistorialTimelineComponent],
  viewProviders: [provideIcons({ lucideCircleAlert })],
  template: `
    <div class="flex h-full overflow-hidden">
      @if (!proyectoSeleccionado()) {
        <!-- Blocked state: no project selected -->
        <div class="flex-1 flex flex-col items-center justify-center text-center p-8">
          <ng-icon name="lucideCircleAlert" size="48" class="text-amber-400 mb-4"></ng-icon>
          <h2 class="text-lg font-semibold text-gray-700">Ningún proyecto seleccionado</h2>
          <p class="text-sm text-gray-500 mt-2 max-w-xs">
            Seleccioná un proyecto desde la lista de proyectos para poder
            consultar el historial de cambios.
          </p>
        </div>
      } @else {
        <!-- Split layout -->
        <app-historial-sidebar-list
          [items]="subjects()"
          [loading]="loadingSubjects()"
          [selectedId]="selectedSubjectId()"
          [nextCursor]="subjectsNextCursor()"
          (selected)="onSelectSubject($event)"
          (searchChange)="onSearch($event)"
          (loadMore)="cargarMasSubjects()"
        />

        <div class="flex-1 overflow-hidden">
          <app-historial-timeline
            [subject]="selectedSubject()"
            [eventos]="eventos()"
            [loading]="loadingTimeline()"
            [loadingMore]="loadingMoreEvents()"
            [nextCursor]="timelineNextCursor()"
            (cargarMas)="cargarMasEventos()"
          />
        </div>
      }
    </div>
  `,
})
export class HistorialCambiosPageComponent implements OnInit {
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly historialService = inject(HistorialService);

  // Destroy ref handled by takeUntilDestroyed
  private readonly destroyed$ = new Subject<void>();
  private readonly searchSubject$ = new Subject<string>();

  // Project
  readonly proyectoSeleccionado = this.selectedProjectService.selectedProject;

  // Subject list
  readonly subjects = signal<AuditSubjectItem[]>([]);
  readonly loadingSubjects = signal(false);
  readonly subjectsNextCursor = signal<string | null>(null);
  private currentSearch = '';

  // Selected subject & timeline
  readonly selectedSubjectId = signal<string | null>(null);
  readonly selectedSubject = signal<AuditSubjectMeta | null>(null);
  readonly eventos = signal<AuditEventoItem[]>([]);
  readonly loadingTimeline = signal(false);
  readonly loadingMoreEvents = signal(false);
  readonly timelineNextCursor = signal<string | null>(null);

  constructor() {
    // Debounced search
    this.searchSubject$
      .pipe(
        debounceTime(300),
        takeUntilDestroyed(),
      )
      .subscribe((term) => {
        this.currentSearch = term;
        this.cargarSubjects(true);
      });
  }

  ngOnInit(): void {
    if (this.proyectoSeleccionado()) {
      this.cargarSubjects(true);
    }
  }

  onSearch(term: string): void {
    this.searchSubject$.next(term);
  }

  onSelectSubject(item: AuditSubjectItem): void {
    this.selectedSubjectId.set(item.auditSubjectId);
    this.selectedSubject.set(null);
    this.eventos.set([]);
    this.timelineNextCursor.set(null);
    this.cargarTimeline(item.auditSubjectId, undefined, false);
  }

  cargarMasSubjects(): void {
    if (this.subjectsNextCursor()) {
      this.cargarSubjects(false, this.subjectsNextCursor()!);
    }
  }

  cargarMasEventos(): void {
    const subjectId = this.selectedSubjectId();
    const cursor = this.timelineNextCursor();
    if (subjectId && cursor) {
      this.cargarTimeline(subjectId, cursor, true);
    }
  }

  private cargarSubjects(reset: boolean, cursor?: string): void {
    const proyecto = this.proyectoSeleccionado();
    if (!proyecto) return;

    if (reset) {
      this.loadingSubjects.set(true);
      this.subjects.set([]);
      this.subjectsNextCursor.set(null);
    }

    this.historialService
      .listarSubjects(proyecto.id, this.currentSearch || undefined, cursor)
      .subscribe({
        next: (res) => {
          const current = reset ? [] : this.subjects();
          this.subjects.set([...current, ...res.items]);
          this.subjectsNextCursor.set(res.nextCursor);
          this.loadingSubjects.set(false);
        },
        error: () => {
          this.loadingSubjects.set(false);
        },
      });
  }

  private cargarTimeline(
    auditSubjectId: string,
    cursor: string | undefined,
    append: boolean,
  ): void {
    const proyecto = this.proyectoSeleccionado();
    if (!proyecto) return;

    if (append) {
      this.loadingMoreEvents.set(true);
    } else {
      this.loadingTimeline.set(true);
    }

    this.historialService
      .obtenerTimeline(proyecto.id, auditSubjectId, cursor)
      .subscribe({
        next: (res) => {
          this.selectedSubject.set(res.subject);
          if (append) {
            this.eventos.update((prev) => [...prev, ...res.eventos]);
          } else {
            this.eventos.set(res.eventos);
          }
          this.timelineNextCursor.set(res.nextCursor);
          this.loadingTimeline.set(false);
          this.loadingMoreEvents.set(false);
        },
        error: () => {
          this.loadingTimeline.set(false);
          this.loadingMoreEvents.set(false);
        },
      });
  }
}
