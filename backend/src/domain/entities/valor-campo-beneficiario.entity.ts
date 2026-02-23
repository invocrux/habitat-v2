export class ValorCampoBeneficiario {
  readonly id: string;
  readonly campoId: string;
  readonly beneficiarioId: string;
  readonly valor: string;
  readonly modificadoBy: string;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;

  constructor(input: ValorCampoBeneficiario) {
    const {
      id,
      campoId,
      beneficiarioId,
      valor,
      modificadoBy,
      fechaCreacion,
      fechaActualizacion,
    } = input;

    this.id = id;
    this.campoId = campoId;
    this.beneficiarioId = beneficiarioId;
    this.valor = valor;
    this.modificadoBy = modificadoBy;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
  }
}
