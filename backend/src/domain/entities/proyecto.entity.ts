export enum EstadoProyecto {
  FORMULACION = "FORMULACION",
  EJECUCION = "EJECUCION",
  FACTURACION = "FACTURACION",
  TERMINADO = "TERMINADO",
}

export class Proyecto {
  readonly id: string;
  readonly nombre: string;
  readonly estado: EstadoProyecto;
  readonly totalBeneficiarios: number;
  readonly creadoBy: string;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;

  constructor(input: Proyecto) {
    const {
      id,
      nombre,
      estado = EstadoProyecto.FORMULACION,
      totalBeneficiarios,
      creadoBy,
      fechaCreacion = new Date(),
      fechaActualizacion = new Date(),
    } = input;

    ((this.id = id),
      (this.nombre = nombre),
      (this.estado = estado),
      (this.totalBeneficiarios = totalBeneficiarios),
      (this.creadoBy = creadoBy),
      (this.fechaCreacion = fechaCreacion),
      (this.fechaActualizacion = fechaActualizacion));
  }
}
