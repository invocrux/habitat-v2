import { PrismaClient, Prisma } from "@prisma/client";
import {
  TablaConsolidada,
  ColumnaConsolidada,
  ConfigTablaConsolidada,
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
        tipo: tabla.tipo,
        columnas: tabla.columnas as unknown as Prisma.InputJsonValue,
        config: tabla.config
          ? (tabla.config as unknown as Prisma.InputJsonValue)
          : Prisma.DbNull,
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

  async obtenerPorIdYProyecto(tablaId: string, proyectoId: string): Promise<TablaConsolidada | null> {
    const tablaDB = await this.prisma.tablaConsolidada.findFirst({
      where: { id: tablaId, proyecto_id: proyectoId },
    });
    return tablaDB ? this.mapearDB(tablaDB) : null;
  }

  async actualizarTabla(tabla: TablaConsolidada): Promise<TablaConsolidada> {
    const tablaDB = await this.prisma.tablaConsolidada.update({
      where: { id: tabla.id },
      data: {
        nombre: tabla.nombre,
        tipo: tabla.tipo,
        columnas: tabla.columnas as unknown as Prisma.InputJsonValue,
        config: tabla.config
          ? (tabla.config as unknown as Prisma.InputJsonValue)
          : Prisma.DbNull,
        auto_charts: tabla.autoCharts,
      },
    });
    return this.mapearDB(tablaDB);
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
      tipo: (tablaDB.tipo as "DATOS" | "AGREGACION") ?? "DATOS",
      columnas: tablaDB.columnas as ColumnaConsolidada[],
      config: tablaDB.config ? (tablaDB.config as ConfigTablaConsolidada) : null,
      autoCharts: tablaDB.auto_charts,
      creadoBy: tablaDB.creado_by,
      fechaCreacion: tablaDB.fecha_creacion,
      fechaActualizacion: tablaDB.fecha_actualizacion,
    });
  }
}
