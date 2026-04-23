import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { FaseBeneficiario } from "../entities/beneficiario.entity.js";
import { TipoProceso, SeccionCampo } from "../entities/campo-personalizado.entity.js";

export interface ConfigurarCampoInput {
  id: string;
  esBasico: boolean;
  esIdentificador: boolean;
  definesProcess: boolean;
  processType: TipoProceso | null;
  stageNumber: number | null;
  fase: string | null;
  orden: number;
  seccion: SeccionCampo;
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
    const identificadores = dto.campos.filter((c) => c.esIdentificador || c.seccion === SeccionCampo.IDENTIFICADOR);
    if (identificadores.length === 0) {
      throw new Error("Debe definir un campo como identificador único.");
    }
    if (identificadores.length > 1) {
      throw new Error("Solo puede haber un campo identificador.");
    }

    // Validación: si hay etapas, debe haber inicio
    const etapas = dto.campos.filter((c) => c.seccion === SeccionCampo.ETAPA || (c.definesProcess && c.processType === TipoProceso.ETAPA));
    const inicio = dto.campos.find((c) => c.seccion === SeccionCampo.INICIO || (c.definesProcess && c.processType === TipoProceso.INICIO));
    if (etapas.length > 0 && !inicio) {
      throw new Error("Se requiere un campo de Inicio de Proceso cuando hay Etapas.");
    }

    // Defense-in-depth: fetch existing column phases so we can detect cross-phase mutations.
    const existingCampos = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(dto.proyectoId);
    const existingFaseById = new Map(existingCampos.map((c) => [c.id, c.fase]));

    const camposValidos = dto.campos.filter((c) => {
      // Global/identifier fields are always valid — they are cross-phase by design.
      const isGlobal = c.esBasico || c.esIdentificador ||
        c.seccion === SeccionCampo.VISIBLE_TODAS ||
        c.seccion === SeccionCampo.IDENTIFICADOR;
      if (isGlobal) return true;
      const existingFase = existingFaseById.get(c.id) ?? null;
      if (existingFase !== null && existingFase !== dto.faseActual) {
        return false;
      }
      return true;
    });

    // Determine faseConfigurada: phase has at least one own visible column
    const currentPhaseVisibleCols = camposValidos.filter(
      (c) =>
        (c.seccion === SeccionCampo.VISIBLE_FASE ||
         c.seccion === SeccionCampo.INICIO ||
         c.seccion === SeccionCampo.ETAPA ||
         c.seccion === SeccionCampo.FIN) &&
        (c.fase === dto.faseActual || !c.fase),
    );
    const phaseHasOwnCols = currentPhaseVisibleCols.length > 0;

    await this.campoPersonalizadoRepository.configurarCamposBulk(
      dto.proyectoId,
      camposValidos.map((c) => {
        const isGlobal =
          c.seccion === SeccionCampo.VISIBLE_TODAS ||
          c.seccion === SeccionCampo.IDENTIFICADOR ||
          c.esBasico ||
          c.esIdentificador;
        const isOwnPhaseField = !isGlobal && c.fase === dto.faseActual;
        const faseConfigurada = isGlobal || (phaseHasOwnCols && isOwnPhaseField);

        // Derive legacy fields from seccion (source of truth)
        const esBasico = c.seccion === SeccionCampo.VISIBLE_TODAS || c.esBasico;
        const esIdentificador = c.seccion === SeccionCampo.IDENTIFICADOR || c.esIdentificador;
        const defineProceso =
          c.seccion === SeccionCampo.INICIO ||
          c.seccion === SeccionCampo.ETAPA ||
          c.seccion === SeccionCampo.FIN ||
          c.definesProcess;
        const tipoProceso = (() => {
          if (c.seccion === SeccionCampo.INICIO) return TipoProceso.INICIO;
          if (c.seccion === SeccionCampo.ETAPA) return TipoProceso.ETAPA;
          if (c.seccion === SeccionCampo.FIN) return TipoProceso.FIN;
          return c.processType;
        })();

        // Determine phase: global sections have fase=null
        const fase = isGlobal ? null : (c.fase as FaseBeneficiario | null);

        return {
          id: c.id,
          esBasico,
          esIdentificador,
          defineProceso,
          tipoProceso,
          numeroEtapa: c.stageNumber,
          fase,
          orden: c.orden,
          faseConfigurada,
          seccion: c.seccion,
        };
      }),
    );

    return { updated: camposValidos.length };
  }
}
