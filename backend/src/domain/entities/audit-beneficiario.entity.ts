export enum TipoEventoAudit {
  CREACION = "CREACION",
  EDICION_CAMPO = "EDICION_CAMPO",
  CAMBIO_FASE = "CAMBIO_FASE",
  ELIMINACION = "ELIMINACION",
  IMPORTACION = "IMPORTACION",
}

export interface AuditCambio {
  fieldKey: string;
  fieldLabel: string;
  before: string | null;
  after: string | null;
  displayType?: string;
}

export interface AuditSubjectInput {
  id?: string;
  proyectoId: string;
  beneficiarioId?: string | null;
  displayName?: string | null;
  identifier?: string | null;
  initials?: string | null;
  isDeleted?: boolean;
  deletedAt?: Date | null;
  subjectSnapshot?: Record<string, unknown> | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class AuditSubject {
  readonly id: string;
  readonly proyectoId: string;
  readonly beneficiarioId: string | null;
  readonly displayName: string | null;
  readonly identifier: string | null;
  readonly initials: string | null;
  readonly isDeleted: boolean;
  readonly deletedAt: Date | null;
  readonly subjectSnapshot: Record<string, unknown> | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(input: AuditSubjectInput) {
    this.id = input.id || "";
    this.proyectoId = input.proyectoId;
    this.beneficiarioId = input.beneficiarioId ?? null;
    this.displayName = input.displayName ?? null;
    this.identifier = input.identifier ?? null;
    this.initials = input.initials ?? null;
    this.isDeleted = input.isDeleted ?? false;
    this.deletedAt = input.deletedAt ?? null;
    this.subjectSnapshot = input.subjectSnapshot ?? null;
    this.createdAt = input.createdAt ?? new Date();
    this.updatedAt = input.updatedAt ?? new Date();
  }
}

export interface AuditEventoInput {
  id?: string;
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
  createdAt?: Date;
}

export class AuditEvento {
  readonly id: string;
  readonly auditSubjectId: string;
  readonly proyectoId: string;
  readonly eventType: TipoEventoAudit;
  readonly source: string | null;
  readonly summary: string;
  readonly changes: AuditCambio[] | null;
  readonly context: Record<string, unknown> | null;
  readonly actorUserId: string | null;
  readonly actorSnapshot: Record<string, unknown> | null;
  readonly groupId: string | null;
  readonly createdAt: Date;

  constructor(input: AuditEventoInput) {
    this.id = input.id || "";
    this.auditSubjectId = input.auditSubjectId;
    this.proyectoId = input.proyectoId;
    this.eventType = input.eventType;
    this.source = input.source ?? null;
    this.summary = input.summary;
    this.changes = input.changes ?? null;
    this.context = input.context ?? null;
    this.actorUserId = input.actorUserId ?? null;
    this.actorSnapshot = input.actorSnapshot ?? null;
    this.groupId = input.groupId ?? null;
    this.createdAt = input.createdAt ?? new Date();
  }
}
