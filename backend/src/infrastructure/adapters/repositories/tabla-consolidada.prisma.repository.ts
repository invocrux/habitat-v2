import { PrismaClient } from "@prisma/client";
import {
  TablaConsolidada,
  ColumnaConsolidada,
} from "../../../domain/entities/tabla-consolidada.entity.js";
import { ITablaConsolidadaRepository } from "../../../domain/ports/repositories/tabla-consolidada.repository.port.js";

export class TablaConsolidadaPrismaRepository implements ITablaConsolidadaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async crearTabla(tabla: TablaConsolidada): Promise<TablaConsolidada> {
    const tablaDB = await this.prisma.tablaConsolidada.create({
      data: {
        ...(tabla.id && { id: tabla.id }),
        nombre: tabla.nombre,
        proyecto_id: tabla.proyectoId,
        columnas: tabla.columnas as unknown as import("@prisma/client").Prisma.InputJsonValue,
        auto_charts: tabla.autoCharts,
        creado_by: tabla.creadoBy,
        fecha_creacion: tabla.fechaCreacion,
      },
    });
    return this.mapearDB(tablaDB);
  }

  async eliminarTabla(id: string): Promise<void> {
    await this.prisma.tablaConsolidada.delete({ where: { id } });
  }

  async listarTablasPorProyecto(proyectoId: string): Promise<TablaConsolidada[]> {
    const tablasDB = await this.prisma.tablaConsolidada.findMany({
      where: { proyecto_id: proyectoId },
    });
    return tablasDB.map((t: any) => this.mapearDB(t));
  }

  private mapearDB(tablaDB: any): TablaConsolidada {
    return new TablaConsolidada({
      id: tablaDB.id,
      nombre: tablaDB.nombre,
      proyectoId: tablaDB.proyecto_id,
      columnas: tablaDB.columnas as ColumnaConsolidada[],
      autoCharts: tablaDB.auto_charts,
      creadoBy: tablaDB.creado_by,
      fechaCreacion: tablaDB.fecha_creacion,
      fechaActualizacion: tablaDB.fecha_actualizacion,
    });
  }
}
