import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { ActualizarCampoDTO, ActualizarCampoResponse } from "../../application/dtos/actualizar-campo.dto.js";
import { TipoProceso } from "../entities/campo-personalizado.entity.js";

export class ActualizarCampoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
  ) {}

  async ejecutar(dto: ActualizarCampoDTO): Promise<ActualizarCampoResponse> {
    // 1. Verificar que el proyecto existe
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    // 2. Verificar que el campo existe
    const campo = await this.campoPersonalizadoRepository.obtenerCampoPorId(dto.campoId);
    if (!campo) {
      throw new Error("Campo no encontrado");
    }

    // 3. Verificar que el campo pertenece al proyecto
    if (campo.proyectoId !== dto.proyectoId) {
      throw new Error("El campo no pertenece al proyecto especificado");
    }

    // 4. Verificar que el campo NO es identificador
    if (campo.esIdentificador) {
      throw new Error("No se puede editar el campo identificador del proyecto");
    }

    // 5. Si fieldName cambió: verificar que no exista otro campo con ese nombre en el proyecto
    const nombreNormalizado = dto.fieldName.trim();
    if (nombreNormalizado.toLowerCase() !== campo.nombre.toLowerCase().trim()) {
      const campoExistente = await this.campoPersonalizadoRepository.obtenerCampoPorNombre(
        dto.proyectoId,
        nombreNormalizado,
      );
      if (campoExistente && campoExistente.id !== dto.campoId) {
        throw new Error("Ya existe un campo con ese nombre");
      }
    }

    // 6. Verificar unicidad de INICIO si aplica
    if (dto.definesProcess && dto.processType === TipoProceso.INICIO) {
      const todosCampos = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(dto.proyectoId);
      const otroInicio = todosCampos.find(
        (c) => c.tipoProceso === TipoProceso.INICIO && c.id !== dto.campoId,
      );
      if (otroInicio) {
        throw new Error("Ya existe un campo con processType INICIO en este proyecto");
      }
    }

    // 7. Verificar unicidad de FIN si aplica
    if (dto.definesProcess && dto.processType === TipoProceso.FIN) {
      const todosCampos = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(dto.proyectoId);
      const otroFin = todosCampos.find(
        (c) => c.tipoProceso === TipoProceso.FIN && c.id !== dto.campoId,
      );
      if (otroFin) {
        throw new Error("Ya existe un campo con processType FIN en este proyecto");
      }
    }

    // 8. Si hay campo desplazado: actualizar su número de etapa
    if (dto.displacedField) {
      await this.campoPersonalizadoRepository.actualizarNumeroEtapa(
        dto.proyectoId,
        dto.displacedField.fieldName,
        dto.displacedField.newStageNumber,
      );
    }

    // 9. Determinar los valores finales de tipoProceso y numeroEtapa
    // Si definesProcess pasa de true a false, limpiar tipoProceso y numeroEtapa
    let tipoProcesofinal: TipoProceso | null = null;
    let numeroEtapaFinal: number | null = null;

    if (dto.definesProcess) {
      tipoProcesofinal = dto.processType;
      numeroEtapaFinal = dto.stageNumber;
    }
    // Si !definesProcess → se quedan en null (limpieza automática)

    // 10. Actualizar el campo con todos los valores (estado siempre consistente)
    const campoActualizado = await this.campoPersonalizadoRepository.actualizarCampo(dto.campoId, {
      nombre: nombreNormalizado,
      ...(dto.listOptions !== null && { opciones: dto.listOptions }),
      defineProceso: dto.definesProcess,
      tipoProceso: tipoProcesofinal,
      numeroEtapa: numeroEtapaFinal,
    });

    return {
      id: campoActualizado.id,
      fieldName: campoActualizado.nombre,
    };
  }
}
