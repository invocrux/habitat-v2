export interface ColumnaConsolidadaDTO {
  id: string;
  label: string;
  fase: string;
}

export interface CrearTablaConsolidadaDTO {
  proyectoId: string;
  nombre: string;
  columnas: ColumnaConsolidadaDTO[];
  autoCharts: boolean;
}
