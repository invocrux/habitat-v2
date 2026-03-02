import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ActualizarProyectoDTO } from "../../application/dtos/actualizar-proyecto.dto.js";
import { Proyecto } from "../entities/proyecto.entity.js";

export class ActualizarProyectoUseCase {
  constructor(private readonly proyectoRepository: IProyectoRepository) {}

  async ejecutar(dto: ActualizarProyectoDTO): Promise<Proyecto> {
    // Verificar que el proyecto existe
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.id);
    if (!proyecto) {
      throw new Error("El proyecto no existe");
    }

    // Actualizar proyecto
    const proyectoActualizado = await this.proyectoRepository.actualizarProyecto(dto.id, {
      nombre: dto.nombre,
      estado: dto.estado,
    });

    return proyectoActualizado;
  }
}
