import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import {
  ColumnaConsolidada,
  ConfigTablaConsolidada,
  TablaConsolidada,
} from "../entities/tabla-consolidada.entity.js";
import { CrearTablaConsolidadaResponse } from "./crear-tabla-consolidada.use-case.js";

export interface ActualizarTablaConsolidadaInput {
  nombre: string;
  tipo: "DATOS" | "AGREGACION";
  columnas: ColumnaConsolidada[];
  config?: ConfigTablaConsolidada | null;
  autoCharts: boolean;
}

export class ActualizarTablaConsolidadaUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly tablaConsolidadaRepository: ITablaConsolidadaRepository,
  ) {}

  async ejecutar(
    proyectoId: string,
    tablaId: string,
    dto: ActualizarTablaConsolidadaInput,
  ): Promise<CrearTablaConsolidadaResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    const existente = await this.tablaConsolidadaRepository.obtenerPorIdYProyecto(tablaId, proyectoId);
    if (!existente) {
      throw new Error("Tabla no encontrada");
    }

    const actualizada = new TablaConsolidada({
      id: existente.id,
      nombre: dto.nombre,
      proyectoId: existente.proyectoId,
      tipo: dto.tipo,
      columnas: dto.columnas,
      config: dto.config ?? null,
      autoCharts: dto.autoCharts,
      creadoBy: existente.creadoBy,
      fechaCreacion: existente.fechaCreacion,
      fechaActualizacion: new Date(),
    });

    const guardada = await this.tablaConsolidadaRepository.actualizarTabla(actualizada);

    return {
      id: guardada.id,
      nombre: guardada.nombre,
      tipo: guardada.tipo,
      columnas: guardada.columnas,
      config: guardada.config,
      autoCharts: guardada.autoCharts,
      fechaCreacion: guardada.fechaCreacion,
    };
  }
}
