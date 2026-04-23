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
  private static readonly CREATE_MANY_BATCH_SIZE = 2000;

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
    if (beneficiarios.length === 0) return [];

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

    for (
      let i = 0;
      i < beneficiariosConId.length;
      i += BeneficiarioPrismaRepository.CREATE_MANY_BATCH_SIZE
    ) {
      const batch = beneficiariosConId.slice(
        i,
        i + BeneficiarioPrismaRepository.CREATE_MANY_BATCH_SIZE,
      );

      await this.prisma.beneficiario.createMany({
        data: batch,
      });
    }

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
    const { proyectoId, fase, filtros, page, limit, campoIds, search } = params;
    const offset = (page - 1) * limit;

    // Construir WHERE base
    const whereClause: any = {
      proyecto_id: proyectoId,
      fase: fase,
    };

    const andConditions: any[] = [];

    // Si hay filtros, necesitamos filtrar por valores en valor_campo_beneficiario
    const filtroEntries = Object.entries(filtros);
    if (filtroEntries.length > 0) {
      // Cada filtro requiere que exista un valor_campo que coincida
      andConditions.push(...filtroEntries.map(([campoId, valores]) => ({
        valores_campos: {
          some: {
            campo_id: campoId,
            valor: { in: valores },
          },
        },
      })));
    }

    // Si hay búsqueda de texto libre, aplicar OR por cada término (comma-separated)
    if (search && search.trim()) {
      const terms = search
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0);

      if (terms.length > 0) {
        andConditions.push({
          valores_campos: {
            some: {
              campo_id: { in: campoIds },
              OR: terms.map((term) => ({
                valor: { contains: term, mode: "insensitive" },
              })),
            },
          },
        });
      }
    }

    if (andConditions.length > 0) {
      whereClause.AND = andConditions;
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
  ): Promise<{ valores: string[]; tieneVacios: boolean }> {
    const [resultado, countVacios] = await Promise.all([
      this.prisma.valorCampoBeneficiario.groupBy({
        by: ["valor"],
        where: {
          campo_id: campoId,
          beneficiario: { proyecto_id: proyectoId },
          valor: { not: null },
        },
        orderBy: { valor: "asc" },
        _count: { valor: true },
      }),
      this.prisma.beneficiario.count({
        where: {
          proyecto_id: proyectoId,
          NOT: {
            valores_campos: {
              some: {
                campo_id: campoId,
                valor: { not: null, gt: "" },
              },
            },
          },
        },
      }),
    ]);

    const valores = resultado
      .map((item) => item.valor)
      .filter((valor): valor is string => typeof valor === "string" && valor.trim().length > 0);

    return { valores, tieneVacios: countVacios > 0 };
  }

  async contarConCondiciones(
    proyectoId: string,
    condiciones: { columnaId: string; valores: string[] }[],
    filtroResponsable?: { columnaId: string; valor: string },
  ): Promise<number> {
    const EMPTY_SENTINEL = "__EMPTY__";

    const condicionesValidas = condiciones.filter(
      (c) => c.columnaId && Array.isArray(c.valores) && c.valores.length > 0,
    );

    const whereAnd: Prisma.BeneficiarioWhereInput[] = condicionesValidas.map((condicion) => {
      const tieneVacios = condicion.valores.includes(EMPTY_SENTINEL);
      const valoresReales = condicion.valores.filter((v) => v !== EMPTY_SENTINEL);

      if (tieneVacios && valoresReales.length === 0) {
        // Solo vacíos: beneficiarios sin valor para ese campo
        return {
          NOT: {
            valores_campos: {
              some: {
                campo_id: condicion.columnaId,
                valor: { not: null, gt: "" },
              },
            },
          },
        };
      }

      if (tieneVacios && valoresReales.length > 0) {
        // Vacíos + valores reales: OR entre ambos
        return {
          OR: [
            {
              valores_campos: {
                some: {
                  campo_id: condicion.columnaId,
                  valor: { in: valoresReales },
                },
              },
            },
            {
              NOT: {
                valores_campos: {
                  some: {
                    campo_id: condicion.columnaId,
                    valor: { not: null, gt: "" },
                  },
                },
              },
            },
          ],
        };
      }

      // Solo valores reales
      return {
        valores_campos: {
          some: {
            campo_id: condicion.columnaId,
            valor: { in: valoresReales },
          },
        },
      };
    });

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
