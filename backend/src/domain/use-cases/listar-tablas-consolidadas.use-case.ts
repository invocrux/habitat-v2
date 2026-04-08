import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import { ConfigTablaConsolidada } from "../entities/tabla-consolidada.entity.js";

export interface TablaConsolidadaItem {
  id: string;
  nombre: string;
  tipo: "DATOS" | "AGREGACION";
  columnas: { id: string; label: string; fase: string }[];
  config: ConfigTablaConsolidada | null;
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
        tipo: t.tipo,
        columnas: t.columnas,
        config: t.config,
        autoCharts: t.autoCharts,
        fechaCreacion: t.fechaCreacion,
      })),
    };
  }
}
