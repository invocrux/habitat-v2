import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { EstadoProyecto, ListarProyectos } from '../../utils';
import { ProjectCardMenuComponent, ProjectCardAction } from '../project-card-menu/project-card-menu.component';

@Component({
  selector: 'app-project-card',
  imports: [NgIcon, ProjectCardMenuComponent],
  templateUrl: './project-card.component.html',
  styleUrl: './project-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectCardComponent {
  readonly proyecto = input.required<ListarProyectos>();
  readonly verDetalles = output<string>();
  readonly menuAction = output<{ projectId: string; action: ProjectCardAction }>();

  readonly showMenu = signal(false);

  // Mapped computed values from ListarProyectos
  readonly nombre = computed(() => this.proyecto().nombre);
  readonly creadoPor = computed(() => this.proyecto().creadoPor);
  readonly totalBeneficiarios = computed(() => this.proyecto().totalBeneficiarios);
  readonly fotoCreadoPor = computed(() => this.proyecto().fotoCreadoPor);
  
  readonly iniciales = computed(() => {
    const nombre = this.proyecto().creadoPor;
    if (!nombre) return '';
    const parts = nombre.split(' ');
    const first = parts[0]?.charAt(0) ?? '';
    const last = parts[1]?.charAt(0) ?? '';
    return (first + last).toUpperCase();
  });

  readonly ultimaActualizacion = computed(() => {
    const fecha = this.proyecto().fechaActualizacion;
    if (!fecha) return 'Sin actualización';
    return this.formatRelativeTime(fecha);
  });

  // Map estado string to EstadoProyecto type
  readonly estado = computed<EstadoProyecto>(() => {
    const estado = this.proyecto().estado?.toUpperCase() as EstadoProyecto;
    const validEstados: EstadoProyecto[] = ['FORMULACION', 'EJECUCION', 'FACTURACION', 'TERMINADO'];
    if (validEstados.includes(estado)) {
      return estado;
    }
    return 'FORMULACION'; // Default fallback
  });

  // Calculate progress based on estado (placeholder until real progress is available)
  readonly progreso = computed(() => {
    const estado = this.estado();
    switch (estado) {
      case 'TERMINADO': return 100;
      case 'FACTURACION': return 75;
      case 'EJECUCION': return 50;
      case 'FORMULACION': return 10;
      default: return 0;
    }
  });

  readonly estadoConfig = computed(() => {
    const configs: Record<
      EstadoProyecto,
      {
        label: string;
        badgeClass: string;
        borderAccentClass: string;
        progressClass: string;
      }
    > = {
      FORMULACION: {
        label: 'Formulación',
        badgeClass: 'bg-slate-100 text-slate-500',
        borderAccentClass: 'border-accent-slate',
        progressClass: 'bg-primary-500 opacity-40',
      },
      EJECUCION: {
        label: 'Ejecución',
        badgeClass: 'bg-primary-100 text-primary-600',
        borderAccentClass: 'border-accent-orange',
        progressClass: 'bg-primary-500',
      },
      FACTURACION: {
        label: 'Facturación',
        badgeClass: 'bg-blue-100 text-blue-600',
        borderAccentClass: 'border-accent-blue',
        progressClass: 'bg-blue-500',
      },
      TERMINADO: {
        label: 'Terminado',
        badgeClass: 'bg-emerald-100 text-emerald-600',
        borderAccentClass: 'border-accent-emerald',
        progressClass: 'bg-emerald-500',
      },
    };
    return configs[this.estado()];
  });

  onVerDetalles(): void {
    this.verDetalles.emit(this.proyecto().id);
  }

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.showMenu.update(v => !v);
  }

  closeMenu(): void {
    this.showMenu.set(false);
  }

  onMenuAction(action: ProjectCardAction): void {
    this.menuAction.emit({ projectId: this.proyecto().id, action });
  }

  private formatRelativeTime(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Hace un momento';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;
    if (diffDays < 7) return `Hace ${diffDays} ${diffDays === 1 ? 'día' : 'días'}`;
    
    return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  }
}
