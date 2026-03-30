import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";

export interface TablaConsolidadaItem {
  id: string;
  nombre: string;
  columnas: { id: string; label: string; fase: string }[];
  autoCharts: boolean;
  fechaCreacion: Date;
}

export interface ListarTablasConsolidadasResponse {
  tablas: TablaConsolidadaItem[];
}

export class ListarTablasConsolidadasUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly tablaConsolidadaRepository: ITablaConsolidadaRepository,
  ) {}

  async ejecutar(proyectoId: string): Promise<ListarTablasConsolidadasResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    const tablas = await this.tablaConsolidadaRepository.listarTablasPorProyecto(proyectoId);

    return {
      tablas: tablas.map((t) => ({
        id: t.id,
        nombre: t.nombre,
        columnas: t.columnas,
        autoCharts: t.autoCharts,
        fechaCreacion: t.fechaCreacion,
      })),
    };
  }
}
