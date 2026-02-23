export enum FaseBeneficiario {
  FORMULACION = "FORMULACION",
  EJECUCION = "EJECUCION",
  FACTURACION = "FACTURACION",
  RECHAZADO = "RECHAZADO",
}

export class Beneficiario {
  readonly id: string;
  readonly proyectoId: string;
  readonly fase: FaseBeneficiario;
  readonly modificadoBy: string;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;

  constructor(input: Beneficiario) {
    const {
      id,
      proyectoId,
      fase = FaseBeneficiario.FORMULACION,
      modificadoBy,
      fechaCreacion = new Date(),
      fechaActualizacion = new Date(),
    } = input;

    this.id = id;
    this.proyectoId = proyectoId;
    this.fase = fase;
    this.modificadoBy = modificadoBy;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
  }
}
