import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import { CrearTablaConsolidadaDTO } from "../../application/dtos/crear-tabla-consolidada.dto.js";
import { ConfigTablaConsolidada, TablaConsolidada } from "../entities/tabla-consolidada.entity.js";

export interface CrearTablaConsolidadaResponse {
  id: string;
  nombre: string;
  tipo: "DATOS" | "AGREGACION";
  columnas: { id: string; label: string; fase: string }[];
  config: ConfigTablaConsolidada | null;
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
      tipo: dto.tipo ?? "DATOS",
      columnas: dto.columnas,
      config: dto.config ?? null,
      autoCharts: dto.autoCharts,
      creadoBy: usuarioId,
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
    });

    const tablaCreada = await this.tablaConsolidadaRepository.crearTabla(nuevaTabla);

    return {
      id: tablaCreada.id,
      nombre: tablaCreada.nombre,
      tipo: tablaCreada.tipo,
      columnas: tablaCreada.columnas,
      config: tablaCreada.config,
      autoCharts: tablaCreada.autoCharts,
      fechaCreacion: tablaCreada.fechaCreacion,
    };
  }
}
