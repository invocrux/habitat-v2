import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { AgregarCampoDTO, AgregarCampoResponse } from "../../application/dtos/agregar-campo.dto.js";
import { CampoPersonalizado, TipoProceso, SeccionCampo } from "../entities/campo-personalizado.entity.js";
import { ValorCampoBeneficiario } from "../entities/valor-campo-beneficiario.entity.js";

export class AgregarCampoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
    private readonly valorCampoRepository: IValorCampoBeneficiarioRepository,
  ) {}

  async ejecutar(dto: AgregarCampoDTO, usuarioId: string): Promise<AgregarCampoResponse> {
    // 1. Verificar que el proyecto existe
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    // 2. Verificar que no exista un campo con el mismo nombre en el proyecto
    const campoExistente = await this.campoPersonalizadoRepository.obtenerCampoPorNombre(
      dto.proyectoId,
      dto.fieldName,
    );

    if (campoExistente) {
      throw new Error(`Ya existe un campo con el nombre "${dto.fieldName}" en este proyecto`);
    }

    // 3. Calcular el orden del nuevo campo
    let nuevoOrden: number;

    if (dto.definesProcess && dto.processType !== TipoProceso.FIN) {
      // INICIO o ETAPA: insertar junto a la etapa correspondiente
      const todosCampos = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(dto.proyectoId);
      const maxOrden = todosCampos.length > 0 ? Math.max(...todosCampos.map(c => c.orden)) : -1;
      nuevoOrden = this.calcularOrdenParaProceso(todosCampos, dto.processType!, dto.stageNumber, maxOrden);
      await this.campoPersonalizadoRepository.incrementarOrdenDesde(dto.proyectoId, nuevoOrden);
    } else {
      // Campo sin proceso o FIN: agregar al final
      const maxOrden = await this.campoPersonalizadoRepository.obtenerMaxOrden(dto.proyectoId);
      nuevoOrden = maxOrden + 1;
    }

    // 4. Crear el campo
    // Determine seccion based on process type
    let seccion: SeccionCampo = SeccionCampo.VISIBLE_FASE;
    if (dto.definesProcess && dto.processType === TipoProceso.INICIO) seccion = SeccionCampo.INICIO;
    else if (dto.definesProcess && dto.processType === TipoProceso.ETAPA) seccion = SeccionCampo.ETAPA;
    else if (dto.definesProcess && dto.processType === TipoProceso.FIN) seccion = SeccionCampo.FIN;

    const nuevoCampo = new CampoPersonalizado({
      id: "",
      proyectoId: dto.proyectoId,
      fase: dto.fase, // Campo asociado a la fase actual
      nombre: dto.fieldName,
      tipoDato: dto.dataType,
      opciones: dto.listOptions ?? [],
      esBasico: false, // Campos creados manualmente nunca son básicos
      esIdentificador: false, // Campos creados manualmente nunca son identificadores
      defineProceso: dto.definesProcess,
      tipoProceso: dto.processType,
      numeroEtapa: dto.stageNumber,
      orden: nuevoOrden,
      seccion,
      creadoBy: usuarioId,
      fechaCreacion: new Date(),
      faseConfigurada: false,
    });

    // 4b. Si hay un campo desplazado, actualizar su número de etapa antes de crear el nuevo
    if (dto.displacedField) {
      await this.campoPersonalizadoRepository.actualizarNumeroEtapa(
        dto.proyectoId,
        dto.displacedField.fieldName,
        dto.displacedField.newStageNumber,
      );
    }

    const campoCreado = await this.campoPersonalizadoRepository.crearCampo(nuevoCampo);

    // 5. Si hay valor por defecto, crear valores para todos los beneficiarios del proyecto
    if (dto.defaultValue !== null && dto.defaultValue !== "") {
      const beneficiarios = await this.beneficiarioRepository.obtenerBeneficiariosPorIdProyecto(
        dto.proyectoId,
      );

      if (beneficiarios.length > 0) {
        const defaultVal = dto.defaultValue; // Ya validamos que no es null
        const valores: ValorCampoBeneficiario[] = beneficiarios.map(
          (b) =>
            new ValorCampoBeneficiario({
              id: "",
              campoId: campoCreado.id,
              beneficiarioId: b.id,
              valor: defaultVal,
              modificadoBy: usuarioId,
              fechaCreacion: new Date(),
              fechaActualizacion: new Date(),
            }),
        );

        await this.valorCampoRepository.crearMuchosValores(valores);
      }
    }

    return {
      id: campoCreado.id,
      fieldName: campoCreado.nombre,
    };
  }

  private calcularOrdenParaProceso(
    campos: CampoPersonalizado[],
    tipoProceso: TipoProceso,
    numeroEtapa: number | null,
    maxOrden: number,
  ): number {
    const camposProceso = campos
      .filter(c => c.defineProceso)
      .sort((a, b) => a.orden - b.orden);

    if (camposProceso.length === 0) {
      return maxOrden + 1;
    }

    if (tipoProceso === TipoProceso.INICIO) {
      return camposProceso[0].orden;
    }

    // ETAPA: insertar después del último campo de proceso con etapa menor
    const anchorCampos = camposProceso.filter(c => {
      if (c.tipoProceso === TipoProceso.INICIO) return true;
      if (c.tipoProceso === TipoProceso.ETAPA && c.numeroEtapa !== null && c.numeroEtapa < numeroEtapa!) return true;
      return false;
    });

    if (anchorCampos.length > 0) {
      return anchorCampos[anchorCampos.length - 1].orden + 1;
    }

    // Sin ancla encontrada: insertar antes del primer campo de proceso
    return camposProceso[0].orden;
  }
}
