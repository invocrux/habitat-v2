import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { AgregarCampoDTO, AgregarCampoResponse } from "../../application/dtos/agregar-campo.dto.js";
import { CampoPersonalizado } from "../entities/campo-personalizado.entity.js";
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

    // 3. Obtener el máximo orden para asignar el siguiente
    const maxOrden = await this.campoPersonalizadoRepository.obtenerMaxOrden(dto.proyectoId);
    const nuevoOrden = maxOrden + 1;

    // 4. Crear el campo
    const nuevoCampo = new CampoPersonalizado({
      id: "",
      proyectoId: dto.proyectoId,
      fase: dto.fase, // Campo asociado a la fase actual
      nombre: dto.fieldName,
      tipoDato: dto.dataType,
      esBasico: false, // Campos creados manualmente nunca son básicos
      esIdentificador: false, // Campos creados manualmente nunca son identificadores
      defineProceso: dto.definesProcess,
      tipoProceso: dto.processType,
      numeroEtapa: dto.stageNumber,
      orden: nuevoOrden,
      creadoBy: usuarioId,
      fechaCreacion: new Date(),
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
}
