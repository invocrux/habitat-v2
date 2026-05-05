import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { IHistorialService } from "../ports/services/historial.service.port.js";
import { TipoEventoHistorial } from "../entities/historial-beneficiario.entity.js";
import {
  CambiarFaseBeneficiariosDTO,
  CambiarFaseBeneficiariosResponse,
} from "../../application/dtos/cambiar-fase-beneficiarios.dto.js";
import { IAuditBeneficiarioRepository } from "../ports/repositories/audit-beneficiario.repository.port.js";
import { TipoEventoAudit } from "../entities/audit-beneficiario.entity.js";

export class CambiarFaseBeneficiariosUseCase {
  constructor(
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly valorCampoRepository: IValorCampoBeneficiarioRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
    private readonly historialService: IHistorialService,
    private readonly auditRepository?: IAuditBeneficiarioRepository,
  ) {}

  async ejecutar(
    dto: CambiarFaseBeneficiariosDTO,
    usuarioId: string,
  ): Promise<CambiarFaseBeneficiariosResponse> {
    // 1. Obtener el campo identificador del proyecto
    const campoIdentificador = await this.campoPersonalizadoRepository.obtenerCampoIdentificador(
      dto.proyectoId,
    );

    if (!campoIdentificador) {
      throw new Error(
        "El proyecto no tiene un campo identificador definido. " +
        "Configure un campo como identificador único antes de cambiar fase."
      );
    }

    // 2. Buscar beneficiarios por el valor del identificador (cédula)
    const mapaIdentificadores = await this.valorCampoRepository.obtenerBeneficiarioIdsPorValoresCampo(
      campoIdentificador.id,
      dto.cedulas,
    );

    // 3. Determinar cuáles cédulas se encontraron y cuáles no
    const encontrados: string[] = [];
    const noEncontrados: string[] = [];

    for (const cedula of dto.cedulas) {
      const cedulaNormalizada = cedula.toLowerCase().trim();
      if (mapaIdentificadores.has(cedulaNormalizada)) {
        encontrados.push(mapaIdentificadores.get(cedulaNormalizada)!);
      } else {
        noEncontrados.push(cedula);
      }
    }

    // 4. Si no se encontró ninguno, retornar sin modificar
    if (encontrados.length === 0) {
      return {
        moved: 0,
        notFound: noEncontrados,
        faseOrigen: "N/A",
        faseDestino: dto.faseDestino,
      };
    }

    // 5. Obtener la fase actual de uno de los beneficiarios (asumimos que están en la misma fase)
    const primerBeneficiario = await this.beneficiarioRepository.obtenerBeneficiarioPorId(
      encontrados[0],
    );
    const faseOrigen = primerBeneficiario?.fase || "DESCONOCIDA";

    // 6. Actualizar la fase de los beneficiarios
    const cantidadActualizada = await this.beneficiarioRepository.cambiarFase(
      encontrados,
      dto.faseDestino,
      usuarioId,
    );

    // 7. Registrar en el historial legacy
    await this.historialService.registrarEventosBulk({
      beneficiarioIds: encontrados,
      tipoEvento: TipoEventoHistorial.CAMBIO_FASE,
      descripcion: `Cambio de fase: ${faseOrigen} → ${dto.faseDestino}`,
      datosAnteriores: { fase: faseOrigen },
      datosNuevos: { fase: dto.faseDestino },
      usuarioId,
      metadata: {
        cantidadBeneficiarios: encontrados.length,
        proyectoId: dto.proyectoId,
      },
    });

    // 8. Nuevo audit: CAMBIO_FASE por beneficiario
    if (this.auditRepository && encontrados.length > 0) {
      try {
        const inputs = await Promise.all(
          encontrados.map(async (beneficiarioId) => {
            const subject = await this.auditRepository!.obtenerOCrearSubject(
              dto.proyectoId,
              beneficiarioId,
            );
            return {
              auditSubjectId: subject.id,
              proyectoId: dto.proyectoId,
              eventType: TipoEventoAudit.CAMBIO_FASE,
              source: "MANUAL" as const,
              summary: `Cambio de fase: ${faseOrigen} → ${dto.faseDestino}`,
              changes: [
                {
                  fieldKey: "fase",
                  fieldLabel: "Fase",
                  before: String(faseOrigen),
                  after: dto.faseDestino,
                },
              ],
              context: { faseOrigen, faseDestino: dto.faseDestino },
              actorUserId: usuarioId,
            };
          }),
        );
        await this.auditRepository.registrarEventosBulk(inputs);
      } catch (e) {
        console.error("[CambiarFase] Error en audit:", e);
      }
    }

    return {
      moved: cantidadActualizada,
      notFound: noEncontrados,
      faseOrigen: String(faseOrigen),
      faseDestino: dto.faseDestino,
    };
  }
}
