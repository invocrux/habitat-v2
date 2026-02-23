export enum FaseBeneficiario {
  FORMULACION = "FORMULACION",
  EJECUCION = "EJECUCION",
  FACTURACION = "FACTURACION",
  RECHAZADO = "RECHAZADO",
}

export class Beneficiario {
  readonly id: string;
  readonly proyectoId: string;
  readonly nombre: string;
  readonly apellido: string;
  readonly cedula: string;
  readonly direccion: string;
  readonly telefono: string | null;
  readonly email: string | null;
  readonly fase: FaseBeneficiario;
  readonly modificadoBy: string;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;

  constructor(input: Beneficiario) {
    const {
      id,
      proyectoId,
      nombre,
      apellido,
      cedula,
      direccion,
      telefono,
      email,
      fase = FaseBeneficiario.FORMULACION,
      modificadoBy,
      fechaCreacion = new Date(),
      fechaActualizacion = new Date(),
    } = input;

    ((this.id = id),
      (this.proyectoId = proyectoId),
      (this.nombre = nombre),
      (this.apellido = apellido),
      (this.cedula = cedula),
      (this.direccion = direccion),
      (this.telefono = telefono),
      (this.email = email),
      (this.fase = fase),
      (this.modificadoBy = modificadoBy),
      (this.fechaCreacion = fechaCreacion),
      (this.fechaActualizacion = fechaActualizacion));
  }
}
