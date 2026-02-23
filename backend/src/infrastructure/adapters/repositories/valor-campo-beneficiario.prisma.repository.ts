import { PrismaClient } from "@prisma/client";
import { ValorCampoBeneficiario } from "../../../domain/entities/valor-campo-beneficiario.entity.js";
import { IValorCampoBeneficiarioRepository } from "../../../domain/ports/repositories/valor-campo-beneficiario.repository.port.js";

export class ValorCampoBeneficiarioPrismaRepository implements IValorCampoBeneficiarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async crearValor(valor: ValorCampoBeneficiario): Promise<ValorCampoBeneficiario> {
    const valorDB = await this.prisma.valorCampoBeneficiario.create({
      data: {
        ...(valor.id && { id: valor.id }),
        campo_id: valor.campoId,
        beneficiario_id: valor.beneficiarioId,
        valor: valor.valor,
        modificado_by: valor.modificadoBy,
        fecha_creacion: valor.fechaCreacion,
      },
    });
    return this.mapearDB(valorDB);
  }

  async crearMuchosValores(valores: ValorCampoBeneficiario[]): Promise<ValorCampoBeneficiario[]> {
    const valoresDB = await this.prisma.$transaction(
      valores.map((v) =>
        this.prisma.valorCampoBeneficiario.create({
          data: {
            ...(v.id && { id: v.id }),
            campo_id: v.campoId,
            beneficiario_id: v.beneficiarioId,
            valor: v.valor,
            modificado_by: v.modificadoBy,
            fecha_creacion: v.fechaCreacion,
          },
        })
      )
    );
    return valoresDB.map((v) => this.mapearDB(v));
  }

  async obtenerValoresPorProyecto(proyectoId: string): Promise<ValorCampoBeneficiario[]> {
    const valoresDB = await this.prisma.valorCampoBeneficiario.findMany({
      where: {
        campo: { proyecto_id: proyectoId },
      },
    });
    return valoresDB.map((v) => this.mapearDB(v));
  }

  async actualizarValor(id: string, valor: string): Promise<ValorCampoBeneficiario> {
    const valorDB = await this.prisma.valorCampoBeneficiario.update({
      where: { id },
      data: { valor },
    });
    return this.mapearDB(valorDB);
  }

  async eliminarValor(id: string): Promise<void> {
    await this.prisma.valorCampoBeneficiario.delete({
      where: { id },
    });
  }

  async eliminarValoresPorBeneficiario(beneficiarioId: string): Promise<void> {
    await this.prisma.valorCampoBeneficiario.deleteMany({
      where: { beneficiario_id: beneficiarioId },
    });
  }

  private mapearDB(valorDB: any): ValorCampoBeneficiario {
    return new ValorCampoBeneficiario({
      id: valorDB.id,
      campoId: valorDB.campo_id,
      beneficiarioId: valorDB.beneficiario_id,
      valor: valorDB.valor,
      modificadoBy: valorDB.modificado_by,
      fechaCreacion: valorDB.fecha_creacion,
      fechaActualizacion: valorDB.fecha_actualizacion,
    });
  }
}
