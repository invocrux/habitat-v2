import { Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEllipsis, lucideUser } from '@ng-icons/lucide';
import { EstadoProyecto, Proyecto } from '../../utils';

@Component({
  selector: 'app-project-card',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideEllipsis, lucideUser })],
  templateUrl: './project-card.component.html',
  styleUrl: './project-card.component.scss',
})
export class ProjectCardComponent {
  proyecto = input.required<Proyecto>();
  verDetalles = output<string>();

  estadoConfig = computed(() => {
    const configs: Record<
      EstadoProyecto,
      {
        label: string;
        badgeClass: string;
        borderClass: string;
        progressClass: string;
      }
    > = {
      EJECUCION: {
        label: 'Ejecución',
        badgeClass: 'bg-primary-100 text-primary-600',
        borderClass: 'border-b-primary-400',
        progressClass: 'bg-primary-500',
      },
      PLANIFICACION: {
        label: 'Planificación',
        badgeClass: 'bg-slate-100 text-slate-500',
        borderClass: 'border-b-slate-200',
        progressClass: 'bg-primary-500 opacity-40',
      },
      FINALIZADO: {
        label: 'Finalizado',
        badgeClass: 'bg-emerald-100 text-emerald-600',
        borderClass: 'border-b-emerald-400',
        progressClass: 'bg-emerald-500',
      },
    };
    return configs[this.proyecto().estado];
  });

  onVerDetalles(): void {
    this.verDetalles.emit(this.proyecto().id);
  }
}
