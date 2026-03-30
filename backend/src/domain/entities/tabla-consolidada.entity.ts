export interface ColumnaConsolidada {
  id: string;
  label: string;
  fase: string;
}

export class TablaConsolidada {
  readonly id: string;
  readonly nombre: string;
  readonly proyectoId: string;
  readonly columnas: ColumnaConsolidada[];
  readonly autoCharts: boolean;
  readonly creadoBy: string;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;

  constructor(input: TablaConsolidada) {
    const {
      id,
      nombre,
      proyectoId,
      columnas = [],
      autoCharts = true,
      creadoBy,
      fechaCreacion = new Date(),
      fechaActualizacion = new Date(),
    } = input;

    this.id = id;
    this.nombre = nombre;
    this.proyectoId = proyectoId;
    this.columnas = columnas;
    this.autoCharts = autoCharts;
    this.creadoBy = creadoBy;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
  }
}
