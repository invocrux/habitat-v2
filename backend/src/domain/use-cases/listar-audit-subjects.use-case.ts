import {
  IAuditBeneficiarioRepository,
  ListarAuditSubjectsParams,
  ListarAuditSubjectsResult,
} from "../ports/repositories/audit-beneficiario.repository.port.js";
import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";

export class ListarAuditSubjectsUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly auditRepository: IAuditBeneficiarioRepository,
  ) {}

  async ejecutar(params: ListarAuditSubjectsParams): Promise<ListarAuditSubjectsResult> {
    const proyecto = await this.proyectoRepository.obtenerPorId(params.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    return this.auditRepository.listarBeneficiariosConAudit(params);
  }
}
