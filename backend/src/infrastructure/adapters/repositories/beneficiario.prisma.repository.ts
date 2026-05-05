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
    const EMPTY_SENTINEL = "__EMPTY__";
    const filtroEntries = Object.entries(filtros);
    if (filtroEntries.length > 0) {
      // Pre-fetch beneficiario IDs that have blank values for each campo that includes
      // __EMPTY__. We resolve blanks in JS so null, empty-string and whitespace-only
      // values all behave exactly like the UI shows them.
      const camposConVacios = filtroEntries
        .filter(([, valores]) => valores.includes(EMPTY_SENTINEL))
        .map(([campoId]) => campoId);

      // Map campoId -> Set<beneficiarioId> for quick lookup
      const blancosPorCampo = new Map<string, Set<string>>();

      if (camposConVacios.length > 0) {
        const beneficiariosBase = await this.prisma.beneficiario.findMany({
          where: {
            proyecto_id: proyectoId,
            ...(fase ? { fase } : {}),
          },
          select: { id: true },
        });

        const beneficiarioIdsBase = beneficiariosBase.map((b) => b.id);

        const valoresCampos = beneficiarioIdsBase.length > 0
          ? await this.prisma.valorCampoBeneficiario.findMany({
              where: {
                campo_id: { in: camposConVacios },
                beneficiario_id: { in: beneficiarioIdsBase },
              },
              select: {
                campo_id: true,
                beneficiario_id: true,
                valor: true,
              },
            })
          : [];

        camposConVacios.forEach((campoId) => {
          const valorPorBeneficiario = new Map<string, string | null>();

          valoresCampos
            .filter((row) => row.campo_id === campoId)
            .forEach((row) => {
              valorPorBeneficiario.set(row.beneficiario_id, row.valor);
            });

          const idsBlancos = beneficiarioIdsBase.filter((beneficiarioId) => {
            const valor = valorPorBeneficiario.get(beneficiarioId);
            if (valor === undefined || valor === null) return true;
            return valor.trim().length === 0;
          });

          blancosPorCampo.set(campoId, new Set(idsBlancos));
        });
      }

      andConditions.push(
        ...filtroEntries.map(([campoId, valores]) => {
          const tieneVacios = valores.includes(EMPTY_SENTINEL);
          const valoresReales = valores.filter((v) => v !== EMPTY_SENTINEL && v.trim().length > 0);
          const idsBlancos = blancosPorCampo.get(campoId);

          const emptyCondition: Prisma.BeneficiarioWhereInput | null =
            tieneVacios && idsBlancos && idsBlancos.size > 0
              ? { id: { in: [...idsBlancos] } }
              : tieneVacios
                ? // Fallback: campo has __EMPTY__ but no whitespace rows found — still
                  // match null/empty via NOT to cover the no-record / null cases
                  {
                    NOT: {
                      valores_campos: {
                        some: {
                          campo_id: campoId,
                          valor: { not: null, gt: "" },
                        },
                      },
                    },
                  }
                : null;

          if (emptyCondition && valoresReales.length === 0) {
            return emptyCondition;
          }

          if (emptyCondition && valoresReales.length > 0) {
            return {
              OR: [
                {
                  valores_campos: {
                    some: {
                      campo_id: campoId,
                      valor: { in: valoresReales },
                    },
                  },
                },
                emptyCondition,
              ],
            };
          }

          // Only real values — no __EMPTY__ selected
          return {
            valores_campos: {
              some: {
                campo_id: campoId,
                valor: { in: valoresReales },
              },
            },
          };
        }),
      );
    }

    // Si hay búsqueda de texto libre, aplicar heurística:
    //  - Con comas      → legacy múltiple separado por comas
    //  - Con letras     → frase única (nombre/persona)
    //  - Solo numérico  → múltiples cédulas separadas por espacios
    // Cualquier whitespace pegado desde Excel (tabs, saltos de línea) se normaliza.
    if (search && search.trim()) {
      const raw = search.replace(/\s+/g, " ").trim();
      const hasCommas = raw.includes(",");
      const hasLetters = /[a-záéíóúüñ]/i.test(raw);

      let terms: string[];

      if (hasCommas) {
        // Legacy: separar por comas
        terms = raw
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter((t) => t.length > 0);
      } else if (hasLetters) {
        // Frase/nombre: tratar como un único término
        terms = [raw.trim().toLowerCase()];
      } else {
        // Solo numérico: separar por espacios (múltiples cédulas)
        terms = raw
          .trim()
          .split(/\s+/)
          .map((t) => t.toLowerCase())
          .filter((t) => t.length > 0);
      }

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
    fase?: FaseBeneficiario,
  ): Promise<{ valores: string[]; tieneVacios: boolean; conteos: { valor: string; count: number }[]; countVacios: number }> {
    const faseFilter = fase ? { fase } : {};
    const [resultado, countVacios] = await Promise.all([
      this.prisma.valorCampoBeneficiario.groupBy({
        by: ["valor"],
        where: {
          campo_id: campoId,
          beneficiario: { proyecto_id: proyectoId, ...faseFilter },
          valor: { not: null },
        },
        orderBy: { valor: "asc" },
        _count: { valor: true },
      }),
      this.prisma.beneficiario.count({
        where: {
          proyecto_id: proyectoId,
          ...faseFilter,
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

    // Separate whitespace-only results (UI renders them as blank) from real values.
    // The groupBy above already excludes null, so whitespace-only strings ARE returned
    // and need to be reclassified as empty rather than treated as real options.
    let extraVaciosCount = 0;
    const conteos = resultado
      .filter((item) => {
        if (typeof item.valor !== "string" || item.valor.trim().length === 0) {
          // Whitespace-only → count them as vacíos
          extraVaciosCount += item._count.valor;
          return false;
        }
        return true;
      })
      .map((item) => ({ valor: item.valor as string, count: item._count.valor }));

    const totalVacios = countVacios + extraVaciosCount;
    const valores = conteos.map((c) => c.valor);

    return { valores, tieneVacios: totalVacios > 0, conteos, countVacios: totalVacios };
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
