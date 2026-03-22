import { PrismaClient } from "@prisma/client";
import { IProyectoRepository, ProyectoConUsuario, ActualizarProyectoInput } from "../../../domain/ports/repositories/proyecto.repository.port.js";
import { Proyecto, EstadoProyecto } from "../../../domain/entities/proyecto.entity.js";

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
    return proyectoDB.map((value: any) => this.mapearDesdeDB(value));
  }

  async listarConUsuario(): Promise<ProyectoConUsuario[]> {
    const proyectosDB = await this.prisma.proyecto.findMany({
      include: {
        usuario: {
          select: {
            nombre: true,
            apellido: true,
            photo_url: true,
          },
        },
      },
      orderBy: {
        fecha_creacion: "desc",
      },
    });

    return proyectosDB.map((p: any) => ({
      id: p.id,
      nombre: p.nombre,
      estado: p.estado as EstadoProyecto,
      totalBeneficiarios: p.total_beneficiarios,
      creadoPor: `${p.usuario.nombre} ${p.usuario.apellido}`,
      fotoCreadoPor: p.usuario.photo_url,
      fechaCreacion: p.fecha_creacion,
      fechaActualizacion: p.fecha_actualizacion,
    }));
  }

  async eliminarProyecto(id: string): Promise<void> {
    await this.prisma.proyecto.delete({
      where: { id },
    });
  }

  async actualizarProyecto(id: string, datos: ActualizarProyectoInput): Promise<Proyecto> {
    const proyectoDB = await this.prisma.proyecto.update({
      where: { id },
      data: {
        ...(datos.nombre && { nombre: datos.nombre }),
        ...(datos.estado && { estado: datos.estado }),
        fecha_actualizacion: new Date(),
      },
    });
    return this.mapearDesdeDB(proyectoDB);
  }

  async actualizarTotalBeneficiarios(id: string, total: number): Promise<void> {
    await this.prisma.proyecto.update({
      where: { id },
      data: {
        total_beneficiarios: total,
        fecha_actualizacion: new Date(),
      },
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
