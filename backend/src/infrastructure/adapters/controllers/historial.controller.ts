import { Request, Response } from "express";
import { ListarAuditSubjectsUseCase } from "../../../domain/use-cases/listar-audit-subjects.use-case.js";
import { ObtenerTimelineUseCase } from "../../../domain/use-cases/obtener-timeline.use-case.js";

export class HistorialController {
  constructor(
    private readonly listarAuditSubjectsUseCase: ListarAuditSubjectsUseCase,
    private readonly obtenerTimelineUseCase: ObtenerTimelineUseCase,
  ) {}

  /**
   * GET /api/proyectos/:proyectoId/historial/beneficiarios
   */
  async listarSubjects(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      if (!proyectoId) {
        res.status(400).json({ error: "proyectoId es requerido" });
        return;
      }

      const search = req.query["search"] as string | undefined;
      const cursor = req.query["cursor"] as string | undefined;
      const limit = req.query["limit"] ? Number(req.query["limit"]) : 50;

      const resultado = await this.listarAuditSubjectsUseCase.ejecutar({
        proyectoId,
        search,
        cursor,
        limit,
      });

      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  /**
   * GET /api/proyectos/:proyectoId/historial/beneficiarios/:auditSubjectId/eventos
   */
  async obtenerTimeline(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const auditSubjectId = req.params.auditSubjectId as string;
      if (!auditSubjectId) {
        res.status(400).json({ error: "auditSubjectId es requerido" });
        return;
      }

      const cursor = req.query["cursor"] as string | undefined;
      const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

      const resultado = await this.obtenerTimelineUseCase.ejecutar({
        auditSubjectId,
        proyectoId,
        cursor,
        limit,
      });

      // Map to API response
      const response = {
        subject: {
          auditSubjectId: resultado.subject.id,
          beneficiarioId: resultado.subject.beneficiarioId,
          displayName: resultado.subject.displayName,
          identifier: resultado.subject.identifier,
          initials: resultado.subject.initials,
          isDeleted: resultado.subject.isDeleted,
        },
        eventos: resultado.eventos.map((e) => ({
          id: e.id,
          eventType: e.eventType,
          source: e.source,
          summary: e.summary,
          changes: e.changes,
          context: e.context,
          actorUserId: e.actorUserId,
          actorNombre: e.actorNombre,
          actorRol: e.actorRol,
          groupId: e.groupId,
          createdAt: e.createdAt.toISOString(),
        })),
        nextCursor: resultado.nextCursor,
      };

      res.status(200).json(response);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}
