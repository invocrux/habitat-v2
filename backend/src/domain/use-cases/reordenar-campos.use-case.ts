import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { ReordenarCamposDTO } from "../../application/dtos/reordenar-campos.dto.js";

export class ReordenarCamposUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
  ) {}

  async ejecutar(dto: ReordenarCamposDTO): Promise<void> {
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    if (dto.campos.length === 0) {
      return;
    }

    await this.campoPersonalizadoRepository.actualizarOrdenMultiple(
      dto.campos.map(c => ({ id: c.campoId, orden: c.nuevoOrden })),
    );
  }
}
