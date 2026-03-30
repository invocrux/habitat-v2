import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError } from 'rxjs';
import { NgApexchartsModule } from 'ng-apexcharts';
import { TableComponent, TableHeader, TableRow } from '@shared/components/table/table.component';
import { LoadingStateComponent } from '@shared/components/loading-state/loading-state.component';
import { ConsolidadoService, TablaConsolidada } from '../../services/consolidado.service';

@Component({
  selector: 'app-consolidado-tabla-view',
  standalone: true,
  imports: [
    TableComponent,
    LoadingStateComponent,
    NgApexchartsModule,
  ],
  templateUrl: './consolidado-tabla-view.component.html',
  styleUrl: './consolidado-tabla-view.component.scss',
})
export class ConsolidadoTablaViewComponent {
  tabla = input.required<TablaConsolidada>();
  proyectoId = input.required<string>();

  private readonly consolidadoService = inject(ConsolidadoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal(false);
  readonly headers = signal<TableHeader[]>([]);
  readonly rows = signal<TableRow[]>([]);

  // Donut chart
  readonly donutSeries = [65, 25, 10];
  readonly donutLabels = ['Columna 1', 'Columna 2', 'Columna 3'];
  readonly donutChartOptions = {
    chart: { type: 'donut' as const, height: 200 },
    colors: ['#f97316', '#0ea5e9', '#e2e8f0'],
    legend: { position: 'right' as const, fontSize: '12px' },
    dataLabels: { enabled: false },
    plotOptions: { pie: { donut: { size: '70%' } } },
  };

  // Bar chart
  readonly barSeries = [{ name: 'Registros', data: [30, 45, 40, 60, 75, 85, 95] }];
  readonly barChartOptions = {
    chart: { type: 'bar' as const, height: 180, toolbar: { show: false } },
    colors: ['#f97316'],
    plotOptions: { bar: { borderRadius: 6, columnWidth: '50%' } },
    dataLabels: { enabled: false },
    xaxis: { categories: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul'] },
    grid: { borderColor: '#f1f5f9' },
    yaxis: { show: false },
  };

  constructor() {
    effect(() => {
      const tabla = this.tabla();
      if (tabla) {
        this.loadDatos();
      }
    });
  }

  loadDatos(): void {
    const proyectoId = this.proyectoId();
    const tablaId = this.tabla().id;
    if (!proyectoId || !tablaId) return;

    this.isLoading.set(true);
    this.headers.set([]);
    this.rows.set([]);

    this.consolidadoService
      .obtenerDatos(proyectoId, tablaId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.isLoading.set(false);
          return EMPTY;
        }),
      )
      .subscribe((response) => {
        const colCount = response.headers.length;
        const widthPercent = colCount > 0 ? `${Math.floor(100 / colCount)}%` : '150px';
        const mappedHeaders: TableHeader[] = response.headers.map((h) => ({
          key: h.key,
          label: h.label,
          width: widthPercent,
        }));
        this.headers.set(mappedHeaders);
        this.rows.set(response.rows);
        this.isLoading.set(false);
      });
  }
}
