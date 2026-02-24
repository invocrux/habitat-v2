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
import { catchError } from 'rxjs';

@Component({
  selector: 'app-proyectos',
  imports: [
    ProjectCardComponent,
    PageHeaderComponent,
    IconButtonComponent,
    PrimaryButtonComponent,
    ImportProjectsModalComponent,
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

  // Modal state
  showImportModal = signal(false);

  // Mock data - después vendrá de un servicio
  proyectos = signal<Proyecto[]>([
    {
      id: '1',
      nombre: 'Mejora de Fachada - Sector Norte',
      beneficiario: 'Juan Pérez',
      estado: 'EJECUCION',
      progreso: 45,
      ultimaActualizacion: 'Hace 2 horas',
      responsable: {
        nombre: 'Arq. Maria Silva',
        avatar: 'https://i.pravatar.cc/150?u=maria',
      },
    },
    {
      id: '2',
      nombre: 'Refuerzo Estructural - Villa Sol',
      beneficiario: 'Elena Ramírez',
      estado: 'PLANIFICACION',
      progreso: 15,
      ultimaActualizacion: 'Ayer, 10:30 AM',
      responsable: {
        nombre: 'Ing. Roberto K.',
        avatar: 'https://i.pravatar.cc/150?u=roberto',
      },
    },
    {
      id: '3',
      nombre: 'Sistema Hidrosanitario - Central',
      beneficiario: 'Carlos Méndez',
      estado: 'FINALIZADO',
      progreso: 100,
      ultimaActualizacion: '24 Oct 2023',
      responsable: {
        nombre: 'Arq. Maria Silva',
        avatar: 'https://i.pravatar.cc/150?u=maria',
      },
    },
    {
      id: '4',
      nombre: 'Cubierta Termoacústica - El Salitre',
      beneficiario: 'Sofía Gómez',
      estado: 'EJECUCION',
      progreso: 72,
      ultimaActualizacion: 'Hace 4 horas',
      responsable: {
        nombre: 'Arq. Luis Toro',
        iniciales: 'LT',
      },
    },
    {
      id: '5',
      nombre: 'Piso Cerámico Habitaciones',
      beneficiario: 'Ricardo Díaz',
      estado: 'PLANIFICACION',
      progreso: 5,
      ultimaActualizacion: 'Hace 2 días',
      responsable: {
        nombre: 'Ing. Roberto K.',
        avatar: 'https://i.pravatar.cc/150?u=roberto',
      },
    },
  ]);

  ngOnInit(): void {
    this.headerService.set({
      title: 'Proyectos',
      subtitle: 'Gestiona y supervisa las mejoras habitacionales activas.',
    });
    this.obtenerProyectos()
  }

  obtenerProyectos() {
    this.service
      .listarProyectos()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
      )
      .subscribe((b) => console.log('proyecto que devuelve el backend', b));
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
