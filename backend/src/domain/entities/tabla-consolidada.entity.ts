export interface ColumnaConsolidada {
  id: string;
  label: string;
  fase: string;
}

export type TipoTablaConsolidada = "DATOS" | "AGREGACION";

export type ModoConstruccionTabla = "RESPONSABLE" | "PROYECTO";

export interface ConfigTablaAgregacion {
  campoAgrupadorId: string;
  campoAgrupadorLabel: string;
  campoAgrupadorOpciones: string[];
}

export interface FiltroResponsableConfig {
  columnaId: string;
  columnaLabel: string;
  valor: string;
}

export interface CondicionFilaFiltro {
  columnaId: string;
  columnaLabel: string;
  valores: string[];
}

export interface FilaTablaFiltro {
  nombre: string;
  condiciones: CondicionFilaFiltro[];
}

export interface ConfigTablaFiltros {
  modoConstruccion: ModoConstruccionTabla;
  filtroResponsable?: FiltroResponsableConfig;
  filas: FilaTablaFiltro[];
}

export type ConfigTablaConsolidada = ConfigTablaAgregacion | ConfigTablaFiltros;

export class TablaConsolidada {
  readonly id: string;
  readonly nombre: string;
  readonly proyectoId: string;
  readonly tipo: TipoTablaConsolidada;
  readonly columnas: ColumnaConsolidada[];
  readonly config: ConfigTablaConsolidada | null;
  readonly autoCharts: boolean;
  readonly creadoBy: string;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;

  constructor(input: TablaConsolidada) {
    const {
      id,
      nombre,
      proyectoId,
      tipo = "DATOS",
      columnas = [],
      config = null,
      autoCharts = true,
      creadoBy,
      fechaCreacion = new Date(),
      fechaActualizacion = new Date(),
    } = input;

    this.id = id;
    this.nombre = nombre;
    this.proyectoId = proyectoId;
    this.tipo = tipo;
    this.columnas = columnas;
    this.config = config;
    this.autoCharts = autoCharts;
    this.creadoBy = creadoBy;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
  }
}
