import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";

export class EliminarTablaConsolidadaUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly tablaConsolidadaRepository: ITablaConsolidadaRepository,
  ) {}

  async ejecutar(proyectoId: string, tablaId: string): Promise<void> {
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    await this.tablaConsolidadaRepository.eliminarTabla(tablaId);
  }
}
