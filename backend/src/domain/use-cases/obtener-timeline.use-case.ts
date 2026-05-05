import {
  IAuditBeneficiarioRepository,
  TimelineParams,
  TimelineResult,
} from "../ports/repositories/audit-beneficiario.repository.port.js";

const ACTIVE_PREFIX = "_active_";

export class ObtenerTimelineUseCase {
  constructor(
    private readonly auditRepository: IAuditBeneficiarioRepository,
  ) {}

  async ejecutar(params: TimelineParams & { proyectoId: string }): Promise<TimelineResult> {
    let auditSubjectId = params.auditSubjectId;

    // Handle synthetic id for active beneficiaries without an audit subject yet
    if (auditSubjectId.startsWith(ACTIVE_PREFIX)) {
      const beneficiarioId = auditSubjectId.slice(ACTIVE_PREFIX.length);
      const subject = await this.auditRepository.obtenerOCrearSubject(
        params.proyectoId,
        beneficiarioId,
      );
      auditSubjectId = subject.id;
    }

    return this.auditRepository.obtenerTimeline({ ...params, auditSubjectId });
  }
}
