import { Prisma, PrismaClient } from "@prisma/client";
import {
  AuditSubject,
  AuditEvento,
  TipoEventoAudit,
  AuditCambio,
} from "../../../domain/entities/audit-beneficiario.entity.js";
import {
  IAuditBeneficiarioRepository,
  ListarAuditSubjectsParams,
  ListarAuditSubjectsResult,
  TimelineParams,
  TimelineResult,
  RegistrarEventoAuditInput,
} from "../../../domain/ports/repositories/audit-beneficiario.repository.port.js";

export class AuditBeneficiarioPrismaRepository implements IAuditBeneficiarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private toNullableJson(
    value: Record<string, unknown> | null | undefined,
  ): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
    if (value === undefined) return undefined;
    if (value === null) return Prisma.JsonNull;
    return value as unknown as Prisma.InputJsonValue;
  }

  async obtenerOCrearSubject(
    proyectoId: string,
    beneficiarioId: string,
    displayName?: string | null,
    identifier?: string | null,
    initials?: string | null,
  ): Promise<AuditSubject> {
    const existing = await this.prisma.auditBeneficiario.findFirst({
      where: { beneficiario_id: beneficiarioId },
    });

    if (existing) {
      // Update display info if provided
      if (displayName || identifier) {
        const updated = await this.prisma.auditBeneficiario.update({
          where: { id: existing.id },
          data: {
            display_name: displayName ?? existing.display_name,
            identifier: identifier ?? existing.identifier,
            initials: initials ?? existing.initials,
          },
        });
        return this.mapSubject(updated);
      }
      return this.mapSubject(existing);
    }

    const created = await this.prisma.auditBeneficiario.create({
      data: {
        proyecto_id: proyectoId,
        beneficiario_id: beneficiarioId,
        display_name: displayName ?? null,
        identifier: identifier ?? null,
        initials: initials ? initials : this.buildInitials(displayName),
        is_deleted: false,
      },
    });

    return this.mapSubject(created);
  }

  async marcarEliminado(
    beneficiarioId: string,
    subjectSnapshot?: Record<string, unknown> | null,
  ): Promise<void> {
    await this.prisma.auditBeneficiario.updateMany({
      where: { beneficiario_id: beneficiarioId, is_deleted: false },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        beneficiario_id: null, // desacoplar del row operativo
        subject_snapshot: this.toNullableJson(subjectSnapshot),
      },
    });
  }

  async listarBeneficiariosConAudit(params: ListarAuditSubjectsParams): Promise<ListarAuditSubjectsResult> {
    const limit = params.limit ?? 50;
    const searchTerm = params.search?.trim().toLowerCase() ?? null;

    // ── Step 1: Fetch active beneficiaries with identifier + display name ──
    // We fetch ALL for the project (no cursor on this path — count is bounded by project size)
    // then merge with audit subjects. Pagination is done after merge.
    const activeBeneficiarios = await this.prisma.beneficiario.findMany({
      where: { proyecto_id: params.proyectoId },
      select: {
        id: true,
        valores_campos: {
          select: {
            valor: true,
            campo: {
              select: {
                es_identificador: true,
                es_basico: true,
                orden: true,
              },
            },
          },
        },
      },
      orderBy: { fecha_creacion: 'asc' },
    });

    // Build per-beneficiario: identifier, displayName, initials
    const activeItems: Array<{
      beneficiarioId: string;
      identifier: string | null;
      displayName: string | null;
      initials: string | null;
    }> = activeBeneficiarios.map((b: any) => {
      const identifierValor = b.valores_campos.find((v: any) => v.campo.es_identificador);
      const displayValor = b.valores_campos
        .filter((v: any) => v.campo.es_basico && !v.campo.es_identificador && v.valor)
        .sort((a: any, z: any) => a.campo.orden - z.campo.orden)[0];

      const identifier = identifierValor?.valor?.trim() || null;
      const displayName = displayValor?.valor?.trim() || identifier || null;
      const initials = this.buildInitials(displayName);

      return { beneficiarioId: b.id, identifier, displayName, initials };
    });

    // ── Step 2: Fetch existing audit subjects for this project (active + deleted) ──
    const existingSubjects = await this.prisma.auditBeneficiario.findMany({
      where: { proyecto_id: params.proyectoId },
      include: {
        eventos: { select: { created_at: true }, orderBy: { created_at: 'desc' }, take: 1 },
        _count: { select: { eventos: true } },
      },
    });

    // Map by beneficiario_id for quick lookup (active subjects)
    const subjectByBenefId = new Map<string, any>();
    const deletedSubjects: any[] = [];
    for (const s of existingSubjects) {
      if (s.beneficiario_id) {
        subjectByBenefId.set(s.beneficiario_id, s);
      } else {
        // is_deleted=true, beneficiario_id=null
        deletedSubjects.push(s);
      }
    }

    // ── Step 3: Build unified list ──
    // Active beneficiarios first (hasHistory or not), then deleted subjects
    type MergedItem = {
      auditSubjectId: string | null;
      beneficiarioId: string | null;
      displayName: string | null;
      identifier: string | null;
      initials: string | null;
      isDeleted: boolean;
      hasHistory: boolean;
      lastEventAt: Date | null;
      _sortKey: string; // for stable sort
    };

    const merged: MergedItem[] = [];

    for (const active of activeItems) {
      const subject = subjectByBenefId.get(active.beneficiarioId);
      merged.push({
        auditSubjectId: subject?.id ?? null,
        beneficiarioId: active.beneficiarioId,
        displayName: subject?.display_name ?? active.displayName,
        identifier: subject?.identifier ?? active.identifier,
        initials: subject?.initials ?? active.initials,
        isDeleted: false,
        hasHistory: subject ? subject._count.eventos > 0 : false,
        lastEventAt: subject?.eventos[0]?.created_at ?? null,
        _sortKey: (subject?.display_name ?? active.displayName ?? '').toLowerCase(),
      });
    }

    for (const del of deletedSubjects) {
      merged.push({
        auditSubjectId: del.id,
        beneficiarioId: null,
        displayName: del.display_name,
        identifier: del.identifier,
        initials: del.initials,
        isDeleted: true,
        hasHistory: del._count.eventos > 0,
        lastEventAt: del.eventos[0]?.created_at ?? null,
        _sortKey: (del.display_name ?? '').toLowerCase(),
      });
    }

    // Sort: non-deleted first, then deleted; within each group: alphabetical displayName
    merged.sort((a, b) => {
      if (a.isDeleted !== b.isDeleted) return a.isDeleted ? 1 : -1;
      return a._sortKey.localeCompare(b._sortKey);
    });

    // ── Step 4: Apply search filter ──
    const filtered = searchTerm
      ? merged.filter(
          (m) =>
            m.displayName?.toLowerCase().includes(searchTerm) ||
            m.identifier?.toLowerCase().includes(searchTerm),
        )
      : merged;

    // ── Step 5: Cursor-based pagination ──
    // cursor = index into the filtered array (encoded as string for compatibility)
    const cursorIndex = params.cursor ? parseInt(params.cursor, 10) : 0;
    const page = filtered.slice(cursorIndex, cursorIndex + limit + 1);
    const hasMore = page.length > limit;
    const items = (hasMore ? page.slice(0, limit) : page).map((m) => ({
      auditSubjectId: m.auditSubjectId ?? `_active_${m.beneficiarioId}`,
      beneficiarioId: m.beneficiarioId,
      displayName: m.displayName,
      identifier: m.identifier,
      initials: m.initials,
      isDeleted: m.isDeleted,
      hasHistory: m.hasHistory,
      lastEventAt: m.lastEventAt,
    }));

    return {
      items,
      nextCursor: hasMore ? String(cursorIndex + limit) : null,
    };
  }

  /** @deprecated Usar listarBeneficiariosConAudit */
  async listarSubjects(params: ListarAuditSubjectsParams): Promise<ListarAuditSubjectsResult> {
    return this.listarBeneficiariosConAudit(params);
  }

  async registrarEvento(input: RegistrarEventoAuditInput): Promise<AuditEvento> {
    const created = await this.prisma.auditEventoBeneficiario.create({
      data: {
        audit_subject_id: input.auditSubjectId,
        proyecto_id: input.proyectoId,
        event_type: input.eventType as any,
        source: input.source ?? null,
        summary: input.summary,
        changes: (input.changes as any) ?? null,
        context: (input.context as any) ?? null,
        actor_user_id: input.actorUserId ?? null,
        actor_snapshot: (input.actorSnapshot as any) ?? null,
        group_id: input.groupId ?? null,
      },
    });

    return this.mapEvento(created);
  }

  async registrarEventosBulk(inputs: RegistrarEventoAuditInput[]): Promise<void> {
    if (inputs.length === 0) return;

    await this.prisma.auditEventoBeneficiario.createMany({
      data: inputs.map((input) => ({
        audit_subject_id: input.auditSubjectId,
        proyecto_id: input.proyectoId,
        event_type: input.eventType as any,
        source: input.source ?? null,
        summary: input.summary,
        changes: (input.changes as any) ?? null,
        context: (input.context as any) ?? null,
        actor_user_id: input.actorUserId ?? null,
        actor_snapshot: (input.actorSnapshot as any) ?? null,
        group_id: input.groupId ?? null,
      })),
    });
  }

  async obtenerTimeline(params: TimelineParams): Promise<TimelineResult> {
    const limit = params.limit ?? 20;

    const subject = await this.prisma.auditBeneficiario.findUnique({
      where: { id: params.auditSubjectId },
    });

    if (!subject) {
      throw new Error("AuditSubject no encontrado");
    }

    const whereEvento: any = { audit_subject_id: params.auditSubjectId };

    if (params.cursor) {
      // cursor-based pagination (use created_at + id for stable ordering)
      whereEvento.created_at = { lt: new Date(params.cursor) };
    }

    const eventos = await this.prisma.auditEventoBeneficiario.findMany({
      where: whereEvento,
      orderBy: { created_at: "desc" },
      take: limit + 1,
      include: {
        actor: {
          select: {
            nombre: true,
            apellido: true,
            rol: { select: { nombre: true } },
          },
        },
      },
    });

    const hasMore = eventos.length > limit;
    const slice = hasMore ? eventos.slice(0, limit) : eventos;

    const nextCursor = hasMore
      ? slice[slice.length - 1].created_at.toISOString()
      : null;

    return {
      subject: this.mapSubject(subject),
      eventos: slice.map((e: any) => ({
        id: e.id,
        auditSubjectId: e.audit_subject_id,
        proyectoId: e.proyecto_id,
        eventType: e.event_type as TipoEventoAudit,
        source: e.source,
        summary: e.summary,
        changes: e.changes as AuditCambio[] | null,
        context: e.context as Record<string, unknown> | null,
        actorUserId: e.actor_user_id,
        actorNombre: e.actor
          ? `${e.actor.nombre} ${e.actor.apellido}`.trim()
          : null,
        actorRol: e.actor?.rol?.nombre ?? null,
        groupId: e.group_id,
        createdAt: e.created_at,
      })),
      nextCursor,
    };
  }

  async obtenerSubjectPorBeneficiarioId(
    beneficiarioId: string,
  ): Promise<AuditSubject | null> {
    const row = await this.prisma.auditBeneficiario.findFirst({
      where: { beneficiario_id: beneficiarioId },
    });
    return row ? this.mapSubject(row) : null;
  }

  // ──────────────────────────────────────────────────────────────
  // Private helpers
  // ──────────────────────────────────────────────────────────────

  private buildInitials(displayName?: string | null): string | null {
    if (!displayName) return null;
    return displayName
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("");
  }

  private mapSubject(row: any): AuditSubject {
    return new AuditSubject({
      id: row.id,
      proyectoId: row.proyecto_id,
      beneficiarioId: row.beneficiario_id ?? null,
      displayName: row.display_name ?? null,
      identifier: row.identifier ?? null,
      initials: row.initials ?? null,
      isDeleted: row.is_deleted,
      deletedAt: row.deleted_at ?? null,
      subjectSnapshot: row.subject_snapshot as Record<string, unknown> | null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  private mapEvento(row: any): AuditEvento {
    return new AuditEvento({
      id: row.id,
      auditSubjectId: row.audit_subject_id,
      proyectoId: row.proyecto_id,
      eventType: row.event_type as TipoEventoAudit,
      source: row.source ?? null,
      summary: row.summary,
      changes: row.changes as AuditCambio[] | null,
      context: row.context as Record<string, unknown> | null,
      actorUserId: row.actor_user_id ?? null,
      actorSnapshot: row.actor_snapshot as Record<string, unknown> | null,
      groupId: row.group_id ?? null,
      createdAt: row.created_at,
    });
  }
}
