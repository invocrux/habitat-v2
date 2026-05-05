import { AuditSubject, AuditEvento, AuditCambio, TipoEventoAudit } from "../../entities/audit-beneficiario.entity.js";

export interface ListarAuditSubjectsParams {
  proyectoId: string;
  search?: string;
  cursor?: string;
  limit?: number;
}

export interface AuditSubjectListItem {
  auditSubjectId: string;
  beneficiarioId: string | null;
  displayName: string | null;
  identifier: string | null;
  initials: string | null;
  isDeleted: boolean;
  hasHistory: boolean;
  lastEventAt: Date | null;
}

export interface ListarAuditSubjectsResult {
  items: AuditSubjectListItem[];
  nextCursor: string | null;
}

export interface TimelineParams {
  auditSubjectId: string;
  cursor?: string;
  limit?: number;
}

export interface AuditEventoDetalle {
  id: string;
  auditSubjectId: string;
  proyectoId: string;
  eventType: TipoEventoAudit;
  source: string | null;
  summary: string;
  changes: AuditCambio[] | null;
  context: Record<string, unknown> | null;
  actorUserId: string | null;
  actorNombre: string | null;
  actorRol: string | null;
  groupId: string | null;
  createdAt: Date;
}

export interface TimelineResult {
  subject: AuditSubject;
  eventos: AuditEventoDetalle[];
  nextCursor: string | null;
}

export interface RegistrarEventoAuditInput {
  auditSubjectId: string;
  proyectoId: string;
  eventType: TipoEventoAudit;
  source?: string | null;
  summary: string;
  changes?: AuditCambio[] | null;
  context?: Record<string, unknown> | null;
  actorUserId?: string | null;
  actorSnapshot?: Record<string, unknown> | null;
  groupId?: string | null;
}

export interface BeneficiarioActivoParaAudit {
  beneficiarioId: string;
  proyectoId: string;
  /** Valor del campo identificador (cédula) */
  identifier: string | null;
  /** Nombre para mostrar (primer valor de campo básico, o null) */
  displayName: string | null;
}

export interface IAuditBeneficiarioRepository {
  /**
   * Devuelve todos los beneficiarios activos del proyecto junto con su
   * AuditSubject (si existe) y los sujetos eliminados que ya no tienen
   * beneficiario activo. Usado por ListarAuditSubjectsUseCase para
   * construir la lista completa: activos sin historial incluidos.
   */
  listarBeneficiariosConAudit(
    params: ListarAuditSubjectsParams,
  ): Promise<ListarAuditSubjectsResult>;

  /**
   * Obtener o crear el AuditSubject para un beneficiario del proyecto.
   * Si no existe, lo crea con la información disponible.
   */
  obtenerOCrearSubject(
    proyectoId: string,
    beneficiarioId: string,
    displayName?: string | null,
    identifier?: string | null,
    initials?: string | null,
  ): Promise<AuditSubject>;

  /**
   * Marcar un AuditSubject como eliminado (captura snapshot final).
   */
  marcarEliminado(
    beneficiarioId: string,
    subjectSnapshot?: Record<string, unknown> | null,
  ): Promise<void>;

  /**
   * Listar AuditSubjects existentes de un proyecto (activos + eliminados).
   * @deprecated Usar listarBeneficiariosConAudit para incluir activos sin historial.
   */
  listarSubjects(params: ListarAuditSubjectsParams): Promise<ListarAuditSubjectsResult>;

  /**
   * Registrar un evento de auditoría.
   */
  registrarEvento(input: RegistrarEventoAuditInput): Promise<AuditEvento>;

  /**
   * Registrar múltiples eventos en bulk.
   */
  registrarEventosBulk(inputs: RegistrarEventoAuditInput[]): Promise<void>;

  /**
   * Obtener timeline paginada de un AuditSubject.
   */
  obtenerTimeline(params: TimelineParams): Promise<TimelineResult>;

  /**
   * Obtener AuditSubject por beneficiario_id (si existe).
   */
  obtenerSubjectPorBeneficiarioId(beneficiarioId: string): Promise<AuditSubject | null>;
}
