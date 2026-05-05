import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { IHistorialBeneficiarioRepository } from "../ports/repositories/historial-beneficiario.repository.port.js";
import {
  ActualizarCeldasDTO,
  ActualizarCeldasResponse,
} from "../../application/dtos/actualizar-celdas.dto.js";
import { HistorialBeneficiario, TipoEventoHistorial } from "../entities/historial-beneficiario.entity.js";
import { CampoPersonalizado } from "../entities/campo-personalizado.entity.js";
import { IAuditBeneficiarioRepository } from "../ports/repositories/audit-beneficiario.repository.port.js";
import { TipoEventoAudit } from "../entities/audit-beneficiario.entity.js";

export class ActualizarCeldasUseCase {
  constructor(
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly valorCampoRepository: IValorCampoBeneficiarioRepository,
    private readonly historialRepository: IHistorialBeneficiarioRepository,
    private readonly auditRepository?: IAuditBeneficiarioRepository,
  ) {}

  async ejecutar(dto: ActualizarCeldasDTO, usuarioId: string): Promise<ActualizarCeldasResponse> {
    const errors: string[] = [];

    // Obtener todos los campos del proyecto para mapear nombre -> campo
    const campos = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(dto.proyectoId);
    const camposPorNombre = new Map<string, CampoPersonalizado>(
      campos.map((c: CampoPersonalizado) => [c.nombre, c])
    );
    const camposPorId = new Map<string, CampoPersonalizado>(
      campos.map((c: CampoPersonalizado) => [c.id, c])
    );

    // Preparar todas las celdas para batch update
    const celdasParaBatch: Array<{
      beneficiarioId: string;
      campoId: string;
      valor: string;
    }> = [];

    // Track de cambios por beneficiario para historial legacy
    const cambiosPorBeneficiario = new Map<string, Record<string, string>>();

    // Pares (beneficiarioId, campoId) para capturar valores previos
    const paresParaAntes: Array<{ beneficiarioId: string; campoId: string }> = [];

    // Procesar y validar todas las celdas
    for (const celda of dto.celdas) {
      for (const [fieldName, valor] of Object.entries(celda.cambios)) {
        const campo = camposPorNombre.get(fieldName);

        if (!campo) {
          errors.push(`Campo "${fieldName}" no encontrado en el proyecto`);
          continue;
        }

        celdasParaBatch.push({
          beneficiarioId: celda.beneficiarioId,
          campoId: campo.id,
          valor,
        });

        paresParaAntes.push({ beneficiarioId: celda.beneficiarioId, campoId: campo.id });

        // Track para historial legacy
        if (!cambiosPorBeneficiario.has(celda.beneficiarioId)) {
          cambiosPorBeneficiario.set(celda.beneficiarioId, {});
        }
        cambiosPorBeneficiario.get(celda.beneficiarioId)![fieldName] = valor;
      }
    }

    // Capturar valores anteriores ANTES del batch update (para audit)
    let valoresAntes: Map<string, string | null> = new Map();
    if (this.auditRepository && paresParaAntes.length > 0) {
      try {
        valoresAntes = await this.valorCampoRepository.obtenerValoresPorBeneficiarioYCampos(paresParaAntes);
      } catch (e) {
        console.error("[ActualizarCeldas] Error capturando valores previos:", e);
      }
    }

    // Ejecutar batch update
    let updated = 0;
    if (celdasParaBatch.length > 0) {
      try {
        updated = await this.valorCampoRepository.actualizarCeldasBatch(
          celdasParaBatch,
          usuarioId,
        );
      } catch (error) {
        errors.push(`Error en actualización batch: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    }

    // Registrar historial legacy (un registro agrupado por beneficiario)
    for (const [beneficiarioId, cambios] of cambiosPorBeneficiario) {
      if (Object.keys(cambios).length > 0) {
        const historial = new HistorialBeneficiario({
          beneficiarioId,
          tipoEvento: TipoEventoHistorial.EDICION,
          descripcion: `Edición de campos: ${Object.keys(cambios).join(", ")}`,
          datosAnteriores: null,
          datosNuevos: cambios,
          usuarioId,
          fechaEvento: new Date(),
        });

        try {
          await this.historialRepository.registrar(historial);
        } catch (error) {
          console.error("Error al registrar historial:", error);
        }
      }
    }

    // ── Nuevo audit: UN evento EDICION_CAMPO POR CAMPO realmente cambiado ──
    if (this.auditRepository) {
      try {
        // Collect real changes per beneficiario (skip no-ops where before === after)
        const cambiosRealesPorBenef = new Map<string, Array<{
          campoId: string;
          fieldLabel: string;
          before: string | null;
          after: string;
        }>>();

        for (const celda of celdasParaBatch) {
          const key = `${celda.beneficiarioId}|${celda.campoId}`;
          const before = valoresAntes.get(key) ?? null;
          const after = celda.valor;

          if (before === after) continue; // no real change — skip

          if (!cambiosRealesPorBenef.has(celda.beneficiarioId)) {
            cambiosRealesPorBenef.set(celda.beneficiarioId, []);
          }
          const campo = camposPorId.get(celda.campoId);
          cambiosRealesPorBenef.get(celda.beneficiarioId)!.push({
            campoId: celda.campoId,
            fieldLabel: campo?.nombre ?? celda.campoId,
            before,
            after,
          });
        }

        // For each beneficiario, obtain/create the audit subject once, then emit
        // ONE EDICION_CAMPO event PER changed field (approved requirement)
        for (const [beneficiarioId, cambios] of cambiosRealesPorBenef) {
          if (cambios.length === 0) continue;
          try {
            const subject = await this.auditRepository.obtenerOCrearSubject(
              dto.proyectoId,
              beneficiarioId,
            );

            // One registrarEvento call per changed field
            for (const cambio of cambios) {
              await this.auditRepository.registrarEvento({
                auditSubjectId: subject.id,
                proyectoId: dto.proyectoId,
                eventType: TipoEventoAudit.EDICION_CAMPO,
                source: "MANUAL",
                summary: `Campo "${cambio.fieldLabel}" editado`,
                changes: [
                  {
                    fieldKey: cambio.campoId,
                    fieldLabel: cambio.fieldLabel,
                    before: cambio.before,
                    after: cambio.after,
                  },
                ],
                actorUserId: usuarioId,
              });
            }
          } catch (e) {
            console.error(`[ActualizarCeldas] Error audit beneficiario ${beneficiarioId}:`, e);
          }
        }
      } catch (e) {
        console.error("[ActualizarCeldas] Error en bloque audit:", e);
      }
    }

    return { updated, errors };
  }
}
