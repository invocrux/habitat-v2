export class EliminarBeneficiarioDTO {
  proyectoId: string;
  beneficiarioId: string;

  constructor(proyectoId: string, beneficiarioId: string) {
    this.proyectoId = proyectoId;
    this.beneficiarioId = beneficiarioId;
  }
}
