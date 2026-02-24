import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import {
  ErrorHandlerService,
  HeaderService,
  ToastService,
} from '../../../shared/services';
import {
  PageHeaderComponent,
  IconButtonComponent,
  PrimaryButtonComponent,
} from '../../../shared/components';
import {
  ProjectCardComponent,
  ImportProjectsModalComponent,
} from '../components';
import { ListarProyectos, Proyecto } from '../utils';
import { ProyectoService } from '../services/proyecto.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, delay, finalize } from 'rxjs';
import { LottieComponent, AnimationOptions } from 'ngx-lottie';

@Component({
  selector: 'app-proyectos',
  imports: [
    ProjectCardComponent,
    PageHeaderComponent,
    IconButtonComponent,
    PrimaryButtonComponent,
    ImportProjectsModalComponent,
    LottieComponent,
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

  // Loading state
  isLoading = signal(true);
  lottieOptions: AnimationOptions = {
    path: 'assets/animations/loading-habitat.json',
  };

  // Modal state
  showImportModal = signal(false);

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

  ngOnInit(): void {
    this.headerService.set({
      title: 'Proyectos',
      subtitle: 'Gestiona y supervisa las mejoras habitacionales activas.',
    });
    this.obtenerProyectos()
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

  onImportCompleted(): void {
    this.showImportModal.set(false);
    this.toast.success({
      title: 'Proyectos importados',
      message: 'Los proyectos se importaron correctamente.',
    });
    // TODO: Refrescar lista de proyectos
  }

  onVerDetalles(id: string): void {
    console.log('Ver detalles del proyecto:', id);
    // TODO: Navegar a detalle del proyecto
  }
}
