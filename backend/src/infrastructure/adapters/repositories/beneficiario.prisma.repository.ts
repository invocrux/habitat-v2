import { PrismaClient } from "@prisma/client";
import {
  Beneficiario,
  FaseBeneficiario,
} from "../../../domain/entities/beneficiario.entity";
import { IBeneficiarioRepository } from "../../../domain/ports/repositories/beneficiario.repository.port";

export class BeneficiarioPrismaRepository implements IBeneficiarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async crearBeneficiario(beneficiario: Beneficiario): Promise<Beneficiario> {
    const beneficiarioDB = await this.prisma.beneficiario.create({
      data: {
        id: beneficiario.id,
        proyecto_id: beneficiario.proyectoId,
        nombre: beneficiario.nombre,
        apellido: beneficiario.apellido,
        cedula: beneficiario.cedula,
        direccion: beneficiario.direccion,
        telefono: beneficiario.telefono,
        email: beneficiario.email,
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
    const beneficiariosDB = await this.prisma.$transaction(
      beneficiarios.map((b) =>
        this.prisma.beneficiario.create({
          data: {
            id: b.id,
            proyecto_id: b.proyectoId,
            nombre: b.nombre,
            apellido: b.apellido,
            cedula: b.cedula,
            direccion: b.direccion,
            telefono: b.telefono,
            email: b.email,
            fase: b.fase,
            modificado_by: b.modificadoBy,
            fecha_creacion: b.fechaCreacion,
            fecha_actualizacion: b.fechaActualizacion,
          },
        }),
      ),
    );

    return beneficiariosDB.map((r) => this.mapearDb(r));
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
      nombre: beneficiario.nombre,
      apellido: beneficiario.apellido,
      cedula: beneficiario.cedula,
      direccion: beneficiario.direccion,
      telefono: beneficiario.telefono,
      email: beneficiario.email,
      fase: beneficiario.fase,
      modificadoBy: beneficiario.modificado_by,
      fechaCreacion: beneficiario.fecha_creacion,
      fechaActualizacion: beneficiario.fecha_actualizacion,
    });
  }
}
