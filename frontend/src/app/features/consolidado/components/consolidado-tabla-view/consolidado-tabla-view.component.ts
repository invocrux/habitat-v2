import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError } from 'rxjs';
import { NgApexchartsModule } from 'ng-apexcharts';
import { TableComponent, TableHeader, TableRow } from '@shared/components/table/table.component';
import { LoadingStateComponent } from '@shared/components/loading-state/loading-state.component';
import { ConsolidadoService, TablaConsolidada } from '../../services/consolidado.service';

interface ItemAgregacion {
  valor: string;
  count: number;
}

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

  // --- Tabla DATOS ---
  readonly headers = signal<TableHeader[]>([]);
  readonly rows = signal<TableRow[]>([]);

  // --- Tabla AGREGACION ---
  readonly itemsAgregacion = signal<ItemAgregacion[]>([]);
  readonly totalAgregacion = signal(0);
  readonly campoLabel = signal('');

  // Computed: total para el header del card
  readonly rowCount = computed(() => {
    if (this.tabla().tipo === 'AGREGACION') return this.totalAgregacion();
    return this.rows().length;
  });

  // Charts para AGREGACION (donut dinámico)
  readonly donutSeries = computed(() => this.itemsAgregacion().map((i) => i.count));
  readonly donutLabels = computed(() => this.itemsAgregacion().map((i) => i.valor));
  readonly donutChartOptions = {
    chart: { type: 'donut' as const, height: 220 },
    colors: ['#f97316', '#0ea5e9', '#10b981', '#8b5cf6', '#ef4444', '#f59e0b', '#6366f1'],
    legend: { position: 'right' as const, fontSize: '12px' },
    dataLabels: { enabled: false },
    plotOptions: { pie: { donut: { size: '70%' } } },
  };

  // Charts para DATOS (bar hardcodeado — placeholder)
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
    this.itemsAgregacion.set([]);
    this.totalAgregacion.set(0);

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
        if (response.tipo === 'AGREGACION') {
          const countHeader = response.headers.find((h) => {
            const key = h.key.toLowerCase();
            return key === 'count' || key === 'cantidad';
          });
          const countKey = countHeader?.key ?? 'count';
          const labelHeader = response.headers.find((h) => h.key !== countKey) ?? response.headers[0];
          const labelKey = labelHeader?.key ?? 'valor';

          this.campoLabel.set(labelHeader?.label ?? 'VALOR');
          this.itemsAgregacion.set(
            response.rows.map((row) => ({
              valor: String(row[labelKey] ?? '-'),
              count: Number(row[countKey] ?? 0),
            })),
          );
          this.totalAgregacion.set(response.total);
        } else {
          const colCount = response.headers.length;
          const widthPercent = colCount > 0 ? `${Math.floor(100 / colCount)}%` : '150px';
          const mappedHeaders: TableHeader[] = response.headers.map((h) => ({
            key: h.key,
            label: h.label,
            width: widthPercent,
          }));
          this.headers.set(mappedHeaders);
          this.rows.set(response.rows);
        }
        this.isLoading.set(false);
      });
  }
}
