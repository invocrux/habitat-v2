import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import {
  ErrorHandlerService,
  HeaderService,
  ToastService,
} from '../../../shared/services';
import {
  PageHeaderComponent,
  IconButtonComponent,
  PrimaryButtonComponent,
  LoadingStateComponent,
  AlertDialogComponent,
  PageTitleComponent,
} from '../../../shared/components';
import {
  ProjectCardComponent,
  ImportProjectsModalComponent,
} from '../components';
import { ListarProyectos } from '../utils';
import { ProyectoService } from '../services/proyecto.service';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize } from 'rxjs';
import { Router } from '@angular/router';
import { ProjectCardAction } from '../components/project-card-menu/project-card-menu.component';

@Component({
  selector: 'app-proyectos',
  imports: [
    ProjectCardComponent,
    PageHeaderComponent,
    PageTitleComponent,
    IconButtonComponent,
    PrimaryButtonComponent,
    ImportProjectsModalComponent,
    LoadingStateComponent,
    AlertDialogComponent,
  ],
  templateUrl: './proyectos.component.html',
  styleUrl: './proyectos.component.scss',
})
export class ProyectosComponent implements OnInit {
  private readonly headerService = inject(HeaderService);
  private readonly toast = inject(ToastService);
  private readonly service = inject(ProyectoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly handleError = inject(ErrorHandlerService);
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly router = inject(Router);
  // Loading state
  isLoading = signal(true);
  isDeleting = signal(false);
  isDuplicating = signal(false);

  // Modal state
  showImportModal = signal(false);

  // Delete confirmation dialog state
  showDeleteDialog = signal(false);
  projectToDelete = signal<{ id: string; nombre: string } | null>(null);

  // Mock data - después vendrá de un servicio
  // {
  //   id: '1',
  //   nombre: 'Mejora de Fachada - Sector Norte',
  //   beneficiario: 'Juan Pérez',
  //   estado: 'EJECUCION',
  //   progreso: 45,
  //   ultimaActualizacion: 'Hace 2 horas',
  //   responsable: {
  //     nombre: 'Arq. Maria Silva',
  //     avatar: 'https://i.pravatar.cc/150?u=maria',
  //   },
  // },
  proyectos = signal<ListarProyectos[]>([]);

  readonly proyectosActivos = computed(() =>
    this.proyectos().filter(p => {
      const e = p.estado?.toUpperCase();
      return e === 'EJECUCION' || e === 'FACTURACION';
    }).length
  );

  ngOnInit(): void {
    this.headerService.set({
      title: 'Proyectos',
      subtitle: 'Gestiona y supervisa las mejoras habitacionales activas.',
    });
    this.obtenerProyectos();
  }

  obtenerProyectos() {
    this.isLoading.set(true);
    this.service
      .listarProyectos()
      .pipe(
        // delay(4000), // TODO: Remover - solo para testing de animación
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((b) => this.proyectos.set(b));
  }

  onNuevoProyecto(): void {
    this.showImportModal.set(true);
  }

  onImportModalClosed(): void {
    this.showImportModal.set(false);
  }

  onImportCompleted(_result: { id: string; nombre: string } | null): void {
    this.showImportModal.set(false);
    this.toast.success({
      title: 'Proyectos importados',
      message: 'Los proyectos se importaron correctamente.',
    });
    this.obtenerProyectos();
  }

  onVerDetalles(id: string): void {
    const proyecto = this.proyectos().find(p => p.id === id);

    if (proyecto) {
      // Guardar proyecto seleccionado en el servicio global
      this.selectedProjectService.select({
        id: proyecto.id,
        nombre: proyecto.nombre
      });

      // Navegar a la fase de formulación
      this.router.navigate(['/fases/formulacion']);
    }
  }

  onMenuAction(event: { projectId: string; action: ProjectCardAction }): void {
    const { projectId, action } = event;
    const proyecto = this.proyectos().find(p => p.id === projectId);

    switch (action) {
      case 'edit':
        this.onEditProject(projectId);
        break;
      case 'duplicate':
        this.onDuplicateProject(projectId, proyecto?.nombre);
        break;
      case 'delete':
        this.onDeleteProject(projectId, proyecto?.nombre);
        break;
      case 'history':
        this.toast.info({ title: 'Próximamente', message: 'El historial estará disponible pronto.' });
        break;
      case 'export':
        this.toast.info({ title: 'Próximamente', message: 'La exportación estará disponible pronto.' });
        break;
    }
  }

  private onEditProject(projectId: string): void {
    // TODO: Implementar modal de edición
    this.toast.info({ title: 'Próximamente', message: 'La edición estará disponible pronto.' });
  }

  private onDuplicateProject(projectId: string, nombre?: string): void {
    if (this.isDuplicating()) return;

    this.isDuplicating.set(true);
    this.service
      .duplicarProyecto(projectId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isDuplicating.set(false)),
      )
      .subscribe(() => {
        this.toast.success({
          title: 'Proyecto duplicado',
          message: `Se creó una copia de "${nombre}".`,
        });
        this.obtenerProyectos();
      });
  }

  private onDeleteProject(projectId: string, nombre?: string): void {
    this.projectToDelete.set({ id: projectId, nombre: nombre || 'Sin nombre' });
    this.showDeleteDialog.set(true);
  }

  onDeleteDialogCancelled(): void {
    this.showDeleteDialog.set(false);
    this.projectToDelete.set(null);
  }

  onDeleteDialogConfirmed(): void {
    const project = this.projectToDelete();
    if (!project) return;

    this.isDeleting.set(true);
    this.service
      .eliminarProyecto(project.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((error) => {
          this.showDeleteDialog.set(false);
          this.projectToDelete.set(null);
          return this.handleError.handle(error);
        }),
        finalize(() => this.isDeleting.set(false)),
      )
      .subscribe(() => {
        this.showDeleteDialog.set(false);
        this.projectToDelete.set(null);
        this.toast.success({
          title: 'Proyecto eliminado',
          message: `El proyecto "${project.nombre}" fue eliminado correctamente.`,
        });
        this.obtenerProyectos();
      });
  }
}
