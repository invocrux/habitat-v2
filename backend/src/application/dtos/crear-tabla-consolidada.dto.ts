export interface ColumnaConsolidadaDTO {
  id: string;
  label: string;
  fase: string;
}

export interface ConfigAgregacionDTO {
  campoAgrupadorId: string;
  campoAgrupadorLabel: string;
  campoAgrupadorOpciones: string[];
}

export interface FiltroResponsableDTO {
  columnaId: string;
  columnaLabel: string;
  valor: string;
}

export interface CondicionFilaFiltroDTO {
  columnaId: string;
  columnaLabel: string;
  valores: string[];
}

export interface FilaTablaFiltroDTO {
  nombre: string;
  condiciones: CondicionFilaFiltroDTO[];
}

export interface ConfigFiltrosDTO {
  modoConstruccion: "RESPONSABLE" | "PROYECTO";
  filtroResponsable?: FiltroResponsableDTO;
  filas: FilaTablaFiltroDTO[];
}

export type ConfigTablaConsolidadaDTO = ConfigAgregacionDTO | ConfigFiltrosDTO;

export interface CrearTablaConsolidadaDTO {
  proyectoId: string;
  nombre: string;
  tipo: "DATOS" | "AGREGACION";
  columnas: ColumnaConsolidadaDTO[];
  config?: ConfigTablaConsolidadaDTO;
  autoCharts: boolean;
}
