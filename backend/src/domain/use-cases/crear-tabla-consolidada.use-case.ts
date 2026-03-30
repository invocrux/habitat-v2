import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import { CrearTablaConsolidadaDTO } from "../../application/dtos/crear-tabla-consolidada.dto.js";
import { TablaConsolidada } from "../entities/tabla-consolidada.entity.js";

export interface CrearTablaConsolidadaResponse {
  id: string;
  nombre: string;
  columnas: { id: string; label: string; fase: string }[];
  autoCharts: boolean;
  fechaCreacion: Date;
}

export class CrearTablaConsolidadaUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly tablaConsolidadaRepository: ITablaConsolidadaRepository,
  ) {}

  async ejecutar(
    dto: CrearTablaConsolidadaDTO,
    usuarioId: string,
  ): Promise<CrearTablaConsolidadaResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    const nuevaTabla = new TablaConsolidada({
      id: "",
      nombre: dto.nombre,
      proyectoId: dto.proyectoId,
      columnas: dto.columnas,
      autoCharts: dto.autoCharts,
      creadoBy: usuarioId,
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
    });

    const tablaCreada = await this.tablaConsolidadaRepository.crearTabla(nuevaTabla);

    return {
      id: tablaCreada.id,
      nombre: tablaCreada.nombre,
      columnas: tablaCreada.columnas,
      autoCharts: tablaCreada.autoCharts,
      fechaCreacion: tablaCreada.fechaCreacion,
    };
  }
}
