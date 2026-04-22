import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { FaseBeneficiario } from "../entities/beneficiario.entity.js";
import { TipoProceso } from "../entities/campo-personalizado.entity.js";

export interface ConfigurarCampoInput {
  id: string;
  esBasico: boolean;
  esIdentificador: boolean;
  definesProcess: boolean;
  processType: TipoProceso | null;
  stageNumber: number | null;
  fase: string | null;
  orden: number;
}

export interface ConfigurarCamposFaseDTO {
  proyectoId: string;
  faseActual: string;
  campos: ConfigurarCampoInput[];
}

export interface ConfigurarCamposFaseResponse {
  updated: number;
}

export class ConfigurarCamposFaseUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
  ) {}

  async ejecutar(dto: ConfigurarCamposFaseDTO): Promise<ConfigurarCamposFaseResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error(`Proyecto con ID ${dto.proyectoId} no encontrado`);
    }

    // Validación: debe haber exactamente un campo identificador
    const identificadores = dto.campos.filter((c) => c.esIdentificador);
    if (identificadores.length === 0) {
      throw new Error("Debe definir un campo como identificador único.");
    }
    if (identificadores.length > 1) {
      throw new Error("Solo puede haber un campo identificador.");
    }

    // Validación: si hay etapas, debe haber inicio
    const etapas = dto.campos.filter((c) => c.definesProcess && c.processType === TipoProceso.ETAPA);
    const inicio = dto.campos.find((c) => c.definesProcess && c.processType === TipoProceso.INICIO);
    if (etapas.length > 0 && !inicio) {
      throw new Error("Se requiere un campo de Inicio de Proceso cuando hay Etapas.");
    }

    // Determine if this phase ends up with at least one own column
    // (non-global: not esBasico and not esIdentificador, belonging to faseActual)
    const currentPhaseCols = dto.campos.filter(
      (c) => !c.esBasico && !c.esIdentificador && c.fase === dto.faseActual,
    );
    const phaseHasOwnCols = currentPhaseCols.length > 0;

    await this.campoPersonalizadoRepository.configurarCamposBulk(
      dto.proyectoId,
      dto.campos.map((c) => {
        // A campo gets faseConfigurada=true only if:
        // - it belongs to the current phase (fase === faseActual) OR is a global (esBasico/esIdentificador)
        // - AND the phase has at least one own column
        const isCurrentPhaseRelated =
          c.fase === dto.faseActual || c.esBasico || c.esIdentificador;
        return {
          id: c.id,
          esBasico: c.esBasico,
          esIdentificador: c.esIdentificador,
          defineProceso: c.definesProcess,
          tipoProceso: c.processType,
          numeroEtapa: c.stageNumber,
          fase: c.fase as FaseBeneficiario | null,
          orden: c.orden,
          faseConfigurada: phaseHasOwnCols && isCurrentPhaseRelated,
        };
      }),
    );

    return { updated: dto.campos.length };
  }
}
