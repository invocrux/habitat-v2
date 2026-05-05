import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { EliminarBeneficiarioDTO } from "../../application/dtos/eliminar-beneficiario.dto.js";
import { IAuditBeneficiarioRepository } from "../ports/repositories/audit-beneficiario.repository.port.js";
import { TipoEventoAudit } from "../entities/audit-beneficiario.entity.js";

export class EliminarBeneficiarioUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
    private readonly auditRepository?: IAuditBeneficiarioRepository,
  ) {}

  async ejecutar(dto: EliminarBeneficiarioDTO, usuarioId?: string): Promise<void> {
    // 1. Verificar que el proyecto existe
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    // 2. Verificar que el beneficiario existe
    const beneficiario = await this.beneficiarioRepository.obtenerBeneficiarioPorId(dto.beneficiarioId);
    if (!beneficiario) {
      throw new Error("Beneficiario no encontrado");
    }

    // 3. Verificar que el beneficiario pertenece al proyecto
    if (beneficiario.proyectoId !== dto.proyectoId) {
      throw new Error("El beneficiario no pertenece al proyecto especificado");
    }

    // 4. Registrar evento de auditoría ANTES de eliminar (si existe audit repo)
    if (this.auditRepository) {
      try {
        const subject = await this.auditRepository.obtenerOCrearSubject(
          dto.proyectoId,
          dto.beneficiarioId,
        );

        await this.auditRepository.registrarEvento({
          auditSubjectId: subject.id,
          proyectoId: dto.proyectoId,
          eventType: TipoEventoAudit.ELIMINACION,
          source: "MANUAL",
          summary: "Beneficiario eliminado",
          context: { fase: beneficiario.fase },
          actorUserId: usuarioId ?? null,
        });

        // Desacoplar el subject del row operativo antes de la FK cascade
        await this.auditRepository.marcarEliminado(dto.beneficiarioId);
      } catch (auditError) {
        console.error("[EliminarBeneficiario] Error de auditoría:", auditError);
      }
    }

    // 5. Eliminar el beneficiario (los valores asociados se eliminan en cascada)
    await this.beneficiarioRepository.eliminarBeneficiarioPorId(dto.beneficiarioId);
  }
}
