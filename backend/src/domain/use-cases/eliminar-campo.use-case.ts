import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { EliminarCampoDTO } from "../../application/dtos/eliminar-campo.dto.js";

export class EliminarCampoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
  ) {}

  async ejecutar(dto: EliminarCampoDTO): Promise<void> {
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

    // 4. Verificar que no es un campo identificador
    if (campo.esIdentificador) {
      throw new Error("No se puede eliminar el campo identificador del proyecto");
    }

    // 5. Eliminar el campo (los valores asociados se eliminan en cascada)
    await this.campoPersonalizadoRepository.eliminarCampo(dto.campoId);
  }
}
