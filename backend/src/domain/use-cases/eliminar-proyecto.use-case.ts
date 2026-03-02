import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";

export class EliminarProyectoUseCase {
  constructor(private readonly proyectoRepository: IProyectoRepository) {}

  async ejecutar(proyectoId: string): Promise<void> {
    // Verificar que el proyecto existe
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error("El proyecto no existe");
    }

    // Eliminar proyecto (cascade eliminará beneficiarios, campos y valores)
    await this.proyectoRepository.eliminarProyecto(proyectoId);
  }
}
