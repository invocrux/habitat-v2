import { Component, inject, OnInit, signal } from '@angular/core';
import { PageTitleComponent, BreadcrumbItem } from '@shared/components/page-title/page-title.component';
import { HeaderService } from '@shared/services/header.service';
import { CrearTablaDinamicaModalComponent } from '../../components/crear-tabla-dinamica-modal/crear-tabla-dinamica-modal.component';
import { WelcomeConsolidadoComponent } from '../../components/welcome-consolidado/welcome-consolidado.component';

@Component({
  selector: 'app-consolidado-layout',
  standalone: true,
  imports: [PageTitleComponent, WelcomeConsolidadoComponent, CrearTablaDinamicaModalComponent],
  templateUrl: './consolidado-layout.component.html',
  styleUrl: './consolidado-layout.component.scss',
})
export class ConsolidadoLayoutComponent implements OnInit {
  private readonly headerService = inject(HeaderService);

  readonly hasTables = signal(false);
  readonly isCreateModalOpen = signal(false);

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Inicio', route: '/home' },
    { label: 'Consolidado' },
  ];

  ngOnInit(): void {
    this.headerService.set({
      title: 'Consolidado',
      subtitle: 'Vista consolidada para crear y gestionar tablas dinamicas.',
    });
  }

  onCreateTable(): void {
    this.isCreateModalOpen.set(true);
  }

  onCreateModalClosed(): void {
    this.isCreateModalOpen.set(false);
  }

  onCreateModalConfirmed(): void {
    this.isCreateModalOpen.set(false);
  }
}
