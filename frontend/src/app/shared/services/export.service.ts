import { Injectable, inject } from '@angular/core';
import * as XLSX from 'xlsx';
import { ToastService } from './toast.service';

export interface ExportColumn {
  key: string;
  label: string;
}

export interface ExportData {
  columns: ExportColumn[];
  rows: Record<string, unknown>[];
  filename?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ExportService {
  private readonly toast = inject(ToastService);

  /**
   * Exporta los datos a formato CSV y descarga el archivo
   */
  exportToCsv(data: ExportData): void {
    try {
      const worksheet = this.createWorksheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Datos');
      
      const filename = `${data.filename || 'export'}.csv`;
      XLSX.writeFile(workbook, filename, { bookType: 'csv' });
      
      this.toast.success({
        title: 'Exportación completada',
        message: `Se descargó el archivo ${filename}`,
      });
    } catch (error) {
      console.error('Error exportando CSV:', error);
      this.toast.error({
        title: 'Error al exportar',
        message: 'No se pudo generar el archivo CSV',
      });
    }
  }

  /**
   * Exporta los datos a formato Excel (XLSX) y descarga el archivo
   */
  exportToExcel(data: ExportData): void {
    try {
      const worksheet = this.createWorksheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Datos');
      
      const filename = `${data.filename || 'export'}.xlsx`;
      XLSX.writeFile(workbook, filename, { bookType: 'xlsx' });
      
      this.toast.success({
        title: 'Exportación completada',
        message: `Se descargó el archivo ${filename}`,
      });
    } catch (error) {
      console.error('Error exportando Excel:', error);
      this.toast.error({
        title: 'Error al exportar',
        message: 'No se pudo generar el archivo Excel',
      });
    }
  }

  /**
   * Crea un worksheet de XLSX a partir de los datos
   */
  private createWorksheet(data: ExportData): XLSX.WorkSheet {
    const { columns, rows } = data;
    
    // Crear array de arrays para el worksheet
    // Primera fila: headers (labels)
    const wsData: unknown[][] = [
      columns.map(col => col.label)
    ];
    
    // Filas de datos
    for (const row of rows) {
      const rowData = columns.map(col => {
        const value = row[col.key];
        return value ?? '';
      });
      wsData.push(rowData);
    }
    
    // Crear worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(wsData);
    
    // Calcular anchos de columna automáticamente
    const colWidths = columns.map((col, index) => {
      // Empezar con el ancho del header
      let maxWidth = col.label.length;
      
      // Revisar cada fila para encontrar el valor más largo
      for (const row of rows) {
        const value = row[col.key];
        if (value !== null && value !== undefined) {
          const valueLength = String(value).length;
          if (valueLength > maxWidth) {
            maxWidth = valueLength;
          }
        }
      }
      
      // Agregar padding y limitar
      return { wch: Math.min(Math.max(maxWidth + 2, 10), 50) };
    });
    
    worksheet['!cols'] = colWidths;
    
    return worksheet;
  }
}
