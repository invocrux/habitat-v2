import { PrismaClient, Prisma, FaseBeneficiario as PrismaFaseBeneficiario } from "@prisma/client";
import {
  Beneficiario,
  FaseBeneficiario,
} from "../../../domain/entities/beneficiario.entity.js";
import {
  IBeneficiarioRepository,
  ObtenerBeneficiariosPaginadosParams,
  ObtenerBeneficiariosPaginadosResult,
  BeneficiarioConValores,
} from "../../../domain/ports/repositories/beneficiario.repository.port.js";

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

    return beneficiariosDb.map((b: any) => this.mapearDb(b));
  }

  async obtenerPorProyectoYFase(
    proyectoId: string,
    fase: FaseBeneficiario,
  ): Promise<Beneficiario[]> {
    const beneficiariosDB = await this.prisma.beneficiario.findMany({
      where: { proyecto_id: proyectoId, fase },
    });
    return beneficiariosDB.map((r: any) => this.mapearDb(r));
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

  async obtenerBeneficiariosPaginados(
    params: ObtenerBeneficiariosPaginadosParams,
  ): Promise<ObtenerBeneficiariosPaginadosResult> {
    const { proyectoId, fase, filtros, page, limit, campoIds } = params;
    const offset = (page - 1) * limit;

    // Construir WHERE base
    const whereClause: any = {
      proyecto_id: proyectoId,
      fase: fase,
    };

    // Si hay filtros, necesitamos filtrar por valores en valor_campo_beneficiario
    const filtroEntries = Object.entries(filtros);
    if (filtroEntries.length > 0) {
      // Cada filtro requiere que exista un valor_campo que coincida
      whereClause.AND = filtroEntries.map(([campoId, valores]) => ({
        valores_campos: {
          some: {
            campo_id: campoId,
            valor: { in: valores },
          },
        },
      }));
    }

    // Obtener total y beneficiarios en paralelo
    const [total, beneficiariosDB] = await Promise.all([
      this.prisma.beneficiario.count({ where: whereClause }),
      this.prisma.beneficiario.findMany({
        where: whereClause,
        skip: offset,
        take: limit,
        orderBy: { fecha_creacion: "asc" },
        include: {
          valores_campos: {
            where: {
              campo_id: { in: campoIds },
            },
            include: {
              campo: {
                select: { nombre: true },
              },
            },
          },
        },
      }),
    ]);

    // Mapear a BeneficiarioConValores
    const beneficiarios: BeneficiarioConValores[] = beneficiariosDB.map((b: any) => {
      const valores: Record<string, string | null> = {};
      b.valores_campos.forEach((vc: any) => {
        valores[vc.campo.nombre] = vc.valor;
      });
      return {
        id: b.id,
        valores,
      };
    });

    return { beneficiarios, total };
  }

  async obtenerTodosPorProyectoConValores(
    proyectoId: string,
    campoIds: string[],
  ): Promise<BeneficiarioConValores[]> {
    const beneficiariosDB = await this.prisma.beneficiario.findMany({
      where: { proyecto_id: proyectoId },
      orderBy: { fecha_creacion: "asc" },
      include: {
        valores_campos: {
          where: {
            campo_id: { in: campoIds },
          },
          include: {
            campo: {
              select: { nombre: true },
            },
          },
        },
      },
    });

    return beneficiariosDB.map((b: any) => {
      const valores: Record<string, string | null> = {};
      b.valores_campos.forEach((vc: any) => {
        valores[vc.campo.nombre] = vc.valor;
      });
      return { id: b.id, valores };
    });
  }

  async cambiarFase(
    beneficiarioIds: string[],
    nuevaFase: FaseBeneficiario,
    usuarioId: string,
  ): Promise<number> {
    if (beneficiarioIds.length === 0) return 0;

    const result = await this.prisma.beneficiario.updateMany({
      where: {
        id: { in: beneficiarioIds },
      },
      data: {
        fase: nuevaFase as PrismaFaseBeneficiario,
        modificado_by: usuarioId,
        fecha_actualizacion: new Date(),
      },
    });

    return result.count;
  }

  async contarPorValorCampo(
    proyectoId: string,
    campoId: string,
  ): Promise<{ valor: string; count: number }[]> {
    const resultado = await this.prisma.valorCampoBeneficiario.groupBy({
      by: ["valor"],
      where: {
        campo_id: campoId,
        beneficiario: { proyecto_id: proyectoId },
        valor: { not: null },
      },
      _count: { valor: true },
    });

    return resultado
      .filter((r: any) => r.valor !== null)
      .map((r: any) => ({
        valor: r.valor as string,
        count: r._count.valor,
      }));
  }

  async obtenerValoresUnicosCampo(
    proyectoId: string,
    campoId: string,
  ): Promise<string[]> {
    const resultado = await this.prisma.valorCampoBeneficiario.groupBy({
      by: ["valor"],
      where: {
        campo_id: campoId,
        beneficiario: { proyecto_id: proyectoId },
        valor: { not: null },
      },
      orderBy: { valor: "asc" },
      _count: { valor: true },
    });

    return resultado
      .map((item) => item.valor)
      .filter((valor): valor is string => typeof valor === "string" && valor.trim().length > 0);
  }

  async contarConCondiciones(
    proyectoId: string,
    condiciones: { columnaId: string; valores: string[] }[],
    filtroResponsable?: { columnaId: string; valor: string },
  ): Promise<number> {
    const condicionesValidas = condiciones.filter(
      (c) => c.columnaId && Array.isArray(c.valores) && c.valores.length > 0,
    );

    const whereAnd: Prisma.BeneficiarioWhereInput[] = condicionesValidas.map((condicion) => ({
      valores_campos: {
        some: {
          campo_id: condicion.columnaId,
          valor: { in: condicion.valores },
        },
      },
    }));

    if (filtroResponsable?.columnaId && filtroResponsable.valor) {
      whereAnd.push({
        valores_campos: {
          some: {
            campo_id: filtroResponsable.columnaId,
            valor: filtroResponsable.valor,
          },
        },
      });
    }

    const where: Prisma.BeneficiarioWhereInput = {
      proyecto_id: proyectoId,
      ...(whereAnd.length > 0 ? { AND: whereAnd } : {}),
    };

    return this.prisma.beneficiario.count({ where });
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
