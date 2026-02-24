import { PrismaClient } from "@prisma/client";
import {
  Beneficiario,
  FaseBeneficiario,
} from "../../../domain/entities/beneficiario.entity.js";
import { IBeneficiarioRepository } from "../../../domain/ports/repositories/beneficiario.repository.port.js";

export class BeneficiarioPrismaRepository implements IBeneficiarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async crearBeneficiario(beneficiario: Beneficiario): Promise<Beneficiario> {
    const beneficiarioDB = await this.prisma.beneficiario.create({
      data: {
        ...(beneficiario.id && { id: beneficiario.id }),
        proyecto_id: beneficiario.proyectoId,
        fase: beneficiario.fase,
        modificado_by: beneficiario.modificadoBy,
        fecha_creacion: beneficiario.fechaCreacion,
        fecha_actualizacion: beneficiario.fechaActualizacion,
      },
    });

    return this.mapearDb(beneficiarioDB);
  }

  async crearMuchosBeneficiarios(
    beneficiarios: Beneficiario[],
  ): Promise<Beneficiario[]> {
    // Generar UUIDs antes del insert para poder retornarlos
    const { randomUUID } = await import("crypto");
    const beneficiariosConId = beneficiarios.map((b) => ({
      id: b.id || randomUUID(),
      proyecto_id: b.proyectoId,
      fase: b.fase,
      modificado_by: b.modificadoBy,
      fecha_creacion: b.fechaCreacion,
      fecha_actualizacion: b.fechaActualizacion,
    }));

    // Un solo INSERT con todos los registros
    await this.prisma.beneficiario.createMany({
      data: beneficiariosConId,
    });

    // Retornar las entidades con los IDs generados
    return beneficiariosConId.map(
      (b) =>
        new Beneficiario({
          id: b.id,
          proyectoId: b.proyecto_id,
          fase: b.fase as FaseBeneficiario,
          modificadoBy: b.modificado_by,
          fechaCreacion: b.fecha_creacion,
          fechaActualizacion: b.fecha_actualizacion,
        }),
    );
  }

  async obtenerBeneficiarioPorId(id: string): Promise<Beneficiario | null> {
    const beneficiarioDB = await this.prisma.beneficiario.findUnique({
      where: { id },
    });
    if (!beneficiarioDB) return null;
    return this.mapearDb(beneficiarioDB);
  }

  async obtenerBeneficiariosPorIdProyecto(
    proyectoId: string,
  ): Promise<Beneficiario[]> {
    const beneficiariosDb = await this.prisma.beneficiario.findMany({
      where: { proyecto_id: proyectoId },
    });

    return beneficiariosDb.map((b) => this.mapearDb(b));
  }

  async obtenerPorProyectoYFase(
    proyectoId: string,
    fase: FaseBeneficiario,
  ): Promise<Beneficiario[]> {
    const beneficiariosDB = await this.prisma.beneficiario.findMany({
      where: { proyecto_id: proyectoId, fase },
    });
    return beneficiariosDB.map((r) => this.mapearDb(r));
  }

  async eliminarBeneficiarioPorId(id: string): Promise<void> {
    await this.prisma.beneficiario.delete({
      where: { id },
    });
  }

  async eliminarMuchosBeneficiarios(
    beneficiarios: Beneficiario[],
  ): Promise<void> {
    const ids = beneficiarios.map((b) => b.id);
    await this.prisma.beneficiario.deleteMany({
      where: { id: { in: ids } },
    });
  }

  private mapearDb(beneficiario: any): Beneficiario {
    return new Beneficiario({
      id: beneficiario.id,
      proyectoId: beneficiario.proyecto_id,
      fase: beneficiario.fase,
      modificadoBy: beneficiario.modificado_by,
      fechaCreacion: beneficiario.fecha_creacion,
      fechaActualizacion: beneficiario.fecha_actualizacion,
    });
  }
}
