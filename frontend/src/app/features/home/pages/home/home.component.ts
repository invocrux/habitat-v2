import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import {
  MetricCardComponent,
  TableComponent,
  TableHeader,
  TableRow,
  TableToolbarComponent,
  PageHeaderComponent,
  PrimaryButtonComponent,
} from '../../../../shared/components';
import { HeaderService } from '../../../../shared/services';
import { AlertsCardComponent, ActivityCardComponent } from '../../components';

interface Metric {
  label: string;
  value: number;
  badge: {
    text: string;
    className: string;
  };
}

@Component({
  selector: 'app-home',
  imports: [
    MetricCardComponent,
    TableComponent,
    TableToolbarComponent,
    AlertsCardComponent,
    ActivityCardComponent,
    PageHeaderComponent,
    PrimaryButtonComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  private readonly headerService = inject(HeaderService);

  @ViewChild(TableComponent) table!: TableComponent;

  // Datos filtrados que recibe la tabla
  filteredRows = signal<TableRow[]>([]);
  metrics: Metric[] = [
    {
      label: 'Total Projects',
      value: 124,
      badge: { text: '+12%', className: 'text-emerald-600 bg-emerald-50' },
    },
    {
      label: 'En Formulación',
      value: 42,
      badge: { text: '34%', className: 'text-slate-400 bg-slate-50' },
    },
    {
      label: 'En Ejecución',
      value: 56,
      badge: { text: 'Active', className: 'text-orange-600 bg-orange-50' },
    },
    {
      label: 'En Facturación',
      value: 26,
      badge: { text: 'Pending', className: 'text-blue-600 bg-blue-50' },
    },
    {
      label: 'Atrasados',
      value: 8,
      badge: { text: 'Critical', className: 'text-red-600 bg-red-50' },
    },
  ];

  tableHeaders: TableHeader[] = [
    { key: 'beneficiario', label: 'Beneficiario', width: '180px' },
    { key: 'proyecto', label: 'Proyecto', width: '200px' },
    { key: 'fase', label: 'Fase', width: '130px' },
    { key: 'avance', label: '% Avance', width: '120px' },
    { key: 'responsable', label: 'Responsable', width: '160px' },
    { key: 'estado', label: 'Estado', width: '130px' },
  ];

  ngOnInit(): void {
    this.headerService.set({
      title: 'Inicio',
      subtitle: 'Resumen operativo del sistema',
    });
  }

  onNuevoProyecto(): void {
    console.log('Crear nuevo proyecto');
    // TODO: Navegar a formulario o abrir modal
  }

  tableRows: TableRow[] = [
    {
      beneficiario: 'Jorge Martínez',
      proyecto: 'Refacción Cocina',
      fase: 'Ejecución',
      avance: '65%',
      responsable: 'Arq. Elena Rosas',
      estado: 'En Revisión',
    },
    {
      beneficiario: 'Lucía Pineda',
      proyecto: 'Ampliación Dormitorio',
      fase: 'Formulación',
      avance: '20%',
      responsable: 'Ing. Roberto Gil',
      estado: 'Pendiente',
    },
    {
      beneficiario: 'Antonio Solís',
      proyecto: 'Sustitución Techos',
      fase: 'Facturación',
      avance: '100%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Aprobado',
    },
    {
      beneficiario: 'Rosa Morales',
      proyecto: 'Mejora Fachada',
      fase: 'Ejecución',
      avance: '45%',
      responsable: 'Ing. Roberto Gil',
      estado: 'En Revisión',
    },
    {
      beneficiario: 'Carlos Ruiz',
      proyecto: 'Reparación Estructura',
      fase: 'Formulación',
      avance: '10%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Pendiente',
    },
    {
      beneficiario: 'María García',
      proyecto: 'Ampliación Sala',
      fase: 'Ejecución',
      avance: '55%',
      responsable: 'Ing. Roberto Gil',
      estado: 'En Revisión',
    },
    {
      beneficiario: 'Juan López',
      proyecto: 'Cambio de Piso',
      fase: 'Facturación',
      avance: '90%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Pendiente',
    },
    {
      beneficiario: 'Patricia Núñez',
      proyecto: 'Cierre Terraza',
      fase: 'Ejecución',
      avance: '75%',
      responsable: 'Ing. Roberto Gil',
      estado: 'En Revisión',
    },
    {
      beneficiario: 'Fernando Díaz',
      proyecto: 'Reforma Baño',
      fase: 'Formulación',
      avance: '30%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Aprobado',
    },
    {
      beneficiario: 'Sofía Ramírez',
      proyecto: 'Impermeabilización',
      fase: 'Ejecución',
      avance: '60%',
      responsable: 'Ing. Roberto Gil',
      estado: 'Pendiente',
    },
    {
      beneficiario: 'Diego Ortiz',
      proyecto: 'Instalación Cocina',
      fase: 'Facturación',
      avance: '100%',
      responsable: 'Arq. Elena Rosas',
      estado: 'En Revisión',
    },
    {
      beneficiario: 'Laura Méndez',
      proyecto: 'Arreglo Cubierta',
      fase: 'Formulación',
      avance: '15%',
      responsable: 'Ing. Roberto Gil',
      estado: 'Aprobado',
    },
  ];

  onAutoSave(modifiedRows: TableRow[]): void {
    // Aquí simulas el guardado automático
    console.log('Auto-guardando:', modifiedRows);
    // TODO: Llamar a un servicio para guardar en el backend
    // Por ahora, solo marcamos como éxito después de 1 segundo
    setTimeout(() => {
      this.table.setSaveStatus('success');
    }, 1000);
  }

  onManualSave(modifiedRows: TableRow[]): void {
    // Aquí manejas el guardado manual
    console.log('Guardando manualmente:', modifiedRows);
    // TODO: Llamar a un servicio para guardar en el backend
    this.table.isSaving.set(true);
    this.table.saveStatus.set('saving');

    setTimeout(() => {
      // Simular respuesta del backend
      const success = Math.random() > 0.3; // 70% de éxito
      if (success) {
        this.table.setSaveStatus('success');
      } else {
        this.table.setSaveStatus('error', 'El servidor rechazó los cambios');
      }
    }, 1500);
  }

  // Toolbar handlers
  onFilteredData(rows: TableRow[]): void {
    this.filteredRows.set(rows);
  }

  onExport(format: 'csv' | 'excel'): void {
    const data =
      this.filteredRows().length > 0 ? this.filteredRows() : this.tableRows;
    console.log(
      `Exportando ${data.length} filas en formato ${format.toUpperCase()}`,
    );
    // TODO: Implementar lógica de exportación
    if (format === 'csv') {
      this.exportToCSV(data);
    } else {
      this.exportToExcel(data);
    }
  }

  onImport(): void {
    console.log('Importar datos - abrir modal o componente de importación');
    // TODO: Abrir modal/componente de importación
  }

  private exportToCSV(data: TableRow[]): void {
    const headers = this.tableHeaders.map((h) => h.label).join(',');
    const rows = data.map((row) =>
      this.tableHeaders.map((h) => `"${row[h.key] ?? ''}"`).join(','),
    );
    const csv = [headers, ...rows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }

  private exportToExcel(data: TableRow[]): void {
    // Para Excel real necesitarías una librería como xlsx
    // Por ahora exportamos como CSV con extensión .xls (funciona en Excel)
    const headers = this.tableHeaders.map((h) => h.label).join('\t');
    const rows = data.map((row) =>
      this.tableHeaders.map((h) => row[h.key] ?? '').join('\t'),
    );
    const content = [headers, ...rows].join('\n');

    const blob = new Blob([content], { type: 'application/vnd.ms-excel' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `export_${new Date().toISOString().split('T')[0]}.xls`;
    link.click();
  }
}
