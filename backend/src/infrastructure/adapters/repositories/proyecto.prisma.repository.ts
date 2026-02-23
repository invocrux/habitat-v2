import { PrismaClient } from "@prisma/client";
import { IProyectoRepository } from "../../../domain/ports/repositories/proyecto.repository.port.js";
import { Proyecto } from "../../../domain/entities/proyecto.entity.js";

export class ProyectoPrismaRepository implements IProyectoRepository {
  constructor(private readonly prisma: PrismaClient) {}
  async crearProyecto(proyecto: Proyecto): Promise<Proyecto> {
    const proyectoDB = await this.prisma.proyecto.create({
      data: {
        ...(proyecto.id && { id: proyecto.id }),
        nombre: proyecto.nombre,
        estado: proyecto.estado,
        total_beneficiarios: proyecto.totalBeneficiarios,
        creado_by: proyecto.creadoBy,
        fecha_creacion: proyecto.fechaCreacion,
        fecha_actualizacion: proyecto.fechaActualizacion,
      },
    });
    return this.mapearDesdeDB(proyectoDB);
  }

  async obtenerPorId(id: string): Promise<Proyecto | null> {
    const proyectoDB = await this.prisma.proyecto.findUnique({
      where: { id },
    });
    if (!proyectoDB) return null;
    return this.mapearDesdeDB(proyectoDB);
  }

  async obtenerTodos(): Promise<Proyecto[]> {
    const proyectoDB = await this.prisma.proyecto.findMany();
    return proyectoDB.map((value) => this.mapearDesdeDB(value));
  }

  async eliminarProyecto(id: string): Promise<void> {
    await this.prisma.proyecto.delete({
      where: { id },
    });
  }

  private mapearDesdeDB(proyectoDB: any): Proyecto {
    return new Proyecto({
      id: proyectoDB.id,
      nombre: proyectoDB.nombre,
      estado: proyectoDB.estado,
      totalBeneficiarios: proyectoDB.total_beneficiarios,
      creadoBy: proyectoDB.creado_by,
      fechaCreacion: proyectoDB.fecha_creacion,
      fechaActualizacion: proyectoDB.fecha_actualizacion,
    });
  }
}
