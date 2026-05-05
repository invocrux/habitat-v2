import { PrismaClient } from "@prisma/client";
import { ValorCampoBeneficiario } from "../../../domain/entities/valor-campo-beneficiario.entity.js";
import { IValorCampoBeneficiarioRepository } from "../../../domain/ports/repositories/valor-campo-beneficiario.repository.port.js";

export class ValorCampoBeneficiarioPrismaRepository implements IValorCampoBeneficiarioRepository {
  private static readonly CREATE_MANY_BATCH_SIZE = 2000;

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
    if (valores.length === 0) return [];

    for (
      let i = 0;
      i < valores.length;
      i += ValorCampoBeneficiarioPrismaRepository.CREATE_MANY_BATCH_SIZE
    ) {
      const batch = valores.slice(
        i,
        i + ValorCampoBeneficiarioPrismaRepository.CREATE_MANY_BATCH_SIZE,
      );

      await this.prisma.valorCampoBeneficiario.createMany({
        data: batch.map((v) => ({
          campo_id: v.campoId,
          beneficiario_id: v.beneficiarioId,
          valor: v.valor,
          modificado_by: v.modificadoBy,
          fecha_creacion: v.fechaCreacion,
        })),
      });
    }

    // createMany no retorna los registros, pero para import no necesitamos los IDs
    return [];
  }

  async obtenerValoresPorProyecto(proyectoId: string): Promise<ValorCampoBeneficiario[]> {
    const valoresDB = await this.prisma.valorCampoBeneficiario.findMany({
      where: {
        campo: { proyecto_id: proyectoId },
      },
    });
    return valoresDB.map((v: any) => this.mapearDB(v));
  }

  async obtenerValoresPorCampo(campoId: string): Promise<string[]> {
    const valoresDB = await this.prisma.valorCampoBeneficiario.findMany({
      where: { campo_id: campoId },
      select: { valor: true },
    });
    // Retornar solo los valores no nulos, normalizados a lowercase para comparación
    return valoresDB
      .map((v: any) => v.valor)
      .filter((v: any): v is string => v !== null && v !== "")
      .map((v: string) => v.toLowerCase().trim());
  }

  async obtenerValoresConFasePorCampo(campoId: string): Promise<Array<{ value: string; fase: string }>> {
    const valoresDB = await this.prisma.valorCampoBeneficiario.findMany({
      where: { campo_id: campoId },
      select: {
        valor: true,
        beneficiario: {
          select: { fase: true },
        },
      },
    });
    return valoresDB
      .filter((v: any) => v.valor !== null && v.valor !== "")
      .map((v: any) => ({
        value: v.valor.toLowerCase().trim(),
        fase: v.beneficiario?.fase ?? "FORMULACION",
      }));
  }

  async actualizarValor(id: string, valor: string): Promise<ValorCampoBeneficiario> {
    const valorDB = await this.prisma.valorCampoBeneficiario.update({
      where: { id },
      data: { valor },
    });
    return this.mapearDB(valorDB);
  }

  async actualizarCelda(
    beneficiarioId: string,
    campoId: string,
    valor: string,
    modificadoBy: string,
  ): Promise<boolean> {
    const ahora = new Date();

    // Buscar si ya existe
    const existente = await this.prisma.valorCampoBeneficiario.findFirst({
      where: {
        beneficiario_id: beneficiarioId,
        campo_id: campoId,
      },
    });

    if (existente) {
      // Actualizar
      await this.prisma.valorCampoBeneficiario.update({
        where: { id: existente.id },
        data: {
          valor,
          modificado_by: modificadoBy,
          fecha_actualizacion: ahora,
        },
      });
    } else {
      // Crear nuevo
      await this.prisma.valorCampoBeneficiario.create({
        data: {
          campo_id: campoId,
          beneficiario_id: beneficiarioId,
          valor,
          modificado_by: modificadoBy,
          fecha_creacion: ahora,
        },
      });
    }

    return true;
  }

  async actualizarCeldasBatch(
    celdas: Array<{
      beneficiarioId: string;
      campoId: string;
      valor: string;
    }>,
    modificadoBy: string,
  ): Promise<number> {
    if (celdas.length === 0) return 0;

    const CHUNK_SIZE = 50;
    const ahora = new Date();

    // Crear pares únicos de beneficiarioId + campoId para buscar existentes
    const paresUnicos = celdas.map(c => ({
      beneficiario_id: c.beneficiarioId,
      campo_id: c.campoId,
    }));

    // Buscar todos los registros existentes en una sola query
    const existentes = await this.prisma.valorCampoBeneficiario.findMany({
      where: {
        OR: paresUnicos,
      },
      select: {
        id: true,
        beneficiario_id: true,
        campo_id: true,
      },
    });

    // Crear mapa de "beneficiarioId|campoId" -> id para lookup rápido
    const existentesMap = new Map<string, string>();
    for (const e of existentes) {
      existentesMap.set(`${e.beneficiario_id}|${e.campo_id}`, e.id);
    }

    // Separar en updates y creates
    const updates: Array<{ id: string; valor: string }> = [];
    const creates: Array<{
      campo_id: string;
      beneficiario_id: string;
      valor: string;
      modificado_by: string;
      fecha_creacion: Date;
    }> = [];

    for (const celda of celdas) {
      const key = `${celda.beneficiarioId}|${celda.campoId}`;
      const existingId = existentesMap.get(key);

      if (existingId) {
        updates.push({ id: existingId, valor: celda.valor });
      } else {
        creates.push({
          campo_id: celda.campoId,
          beneficiario_id: celda.beneficiarioId,
          valor: celda.valor,
          modificado_by: modificadoBy,
          fecha_creacion: ahora,
        });
      }
    }

    // Ejecutar updates en chunks usando $transaction([...]) no-interactivo para evitar timeout
    let totalModificados = 0;

    if (updates.length > 0) {
      for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
        const chunk = updates.slice(i, i + CHUNK_SIZE);
        await this.prisma.$transaction(
          chunk.map(u =>
            this.prisma.valorCampoBeneficiario.update({
              where: { id: u.id },
              data: {
                valor: u.valor,
                modificado_by: modificadoBy,
                fecha_actualizacion: ahora,
              },
            }),
          ),
        );
      }
      totalModificados += updates.length;
    }

    // Bulk creates en chunks con createMany
    if (creates.length > 0) {
      for (let i = 0; i < creates.length; i += CHUNK_SIZE) {
        const chunk = creates.slice(i, i + CHUNK_SIZE);
        await this.prisma.valorCampoBeneficiario.createMany({ data: chunk });
      }
      totalModificados += creates.length;
    }

    return totalModificados;
  }

  async eliminarValor(id: string): Promise<void> {
    await this.prisma.valorCampoBeneficiario.delete({
      where: { id },
    });
  }

  async obtenerValoresPorBeneficiarioYCampos(
    pares: Array<{ beneficiarioId: string; campoId: string }>,
  ): Promise<Map<string, string | null>> {
    if (pares.length === 0) return new Map();

    const rows = await this.prisma.valorCampoBeneficiario.findMany({
      where: { OR: pares.map((p) => ({ beneficiario_id: p.beneficiarioId, campo_id: p.campoId })) },
      select: { beneficiario_id: true, campo_id: true, valor: true },
    });

    const result = new Map<string, string | null>();
    for (const row of rows) {
      result.set(`${row.beneficiario_id}|${row.campo_id}`, row.valor ?? null);
    }
    return result;
  }

  async eliminarValoresPorBeneficiario(beneficiarioId: string): Promise<void> {
    await this.prisma.valorCampoBeneficiario.deleteMany({
      where: { beneficiario_id: beneficiarioId },
    });
  }

  async obtenerBeneficiarioIdsPorValoresCampo(
    campoId: string,
    valores: string[],
  ): Promise<Map<string, string>> {
    // Normalizar valores para búsqueda case-insensitive
    const valoresLower = valores.map((v) => v.toLowerCase().trim());

    const resultados = await this.prisma.valorCampoBeneficiario.findMany({
      where: {
        campo_id: campoId,
      },
      select: {
        valor: true,
        beneficiario_id: true,
      },
    });

    // Crear mapa de valor normalizado -> beneficiario_id
    const mapa = new Map<string, string>();
    for (const r of resultados) {
      if (r.valor) {
        const valorNormalizado = r.valor.toLowerCase().trim();
        if (valoresLower.includes(valorNormalizado)) {
          mapa.set(valorNormalizado, r.beneficiario_id);
        }
      }
    }

    return mapa;
  }

  async upsertValoresPorCampoYBeneficiarios(
    campoId: string,
    beneficiarioIds: string[],
    nuevoValor: string,
    modificadoBy: string,
  ): Promise<number> {
    // Usar upsert en transacción para cada beneficiario
    const ahora = new Date();
    let modificados = 0;

    // Usar createMany para los que no existen y updateMany para los que sí
    // Primero obtenemos los que ya existen
    const existentes = await this.prisma.valorCampoBeneficiario.findMany({
      where: {
        campo_id: campoId,
        beneficiario_id: { in: beneficiarioIds },
      },
      select: { beneficiario_id: true },
    });

    const existentesSet = new Set(existentes.map((e: { beneficiario_id: string }) => e.beneficiario_id));
    const nuevos = beneficiarioIds.filter((id) => !existentesSet.has(id));

    // Actualizar existentes
    if (existentesSet.size > 0) {
      const updateResult = await this.prisma.valorCampoBeneficiario.updateMany({
        where: {
          campo_id: campoId,
          beneficiario_id: { in: Array.from(existentesSet) },
        },
        data: {
          valor: nuevoValor,
          modificado_by: modificadoBy,
          fecha_actualizacion: ahora,
        },
      });
      modificados += updateResult.count;
    }

    // Crear nuevos
    if (nuevos.length > 0) {
      await this.prisma.valorCampoBeneficiario.createMany({
        data: nuevos.map((beneficiarioId) => ({
          campo_id: campoId,
          beneficiario_id: beneficiarioId,
          valor: nuevoValor,
          modificado_by: modificadoBy,
          fecha_creacion: ahora,
        })),
      });
      modificados += nuevos.length;
    }

    return modificados;
  }

  async obtenerValoresRawPorCampo(campoId: string): Promise<(string | null)[]> {
    const rows = await this.prisma.valorCampoBeneficiario.findMany({
      where: { campo_id: campoId },
      select: { valor: true },
    });
    return rows.map((r: any) => r.valor ?? null);
  }

  async limpiarValoresIncompatibles(
    campoId: string,
    compatibleValues: string[],
  ): Promise<number> {
    // Fetch all current records for the field
    const rows = await this.prisma.valorCampoBeneficiario.findMany({
      where: { campo_id: campoId },
      select: { id: true, valor: true },
    });

    const incompatibleIds: string[] = [];
    for (const row of rows) {
      const v = row.valor;
      if (v === null || v === "") continue; // already empty — skip
      const isCompat = compatibleValues.some(
        (cv) => cv.toLowerCase() === v.toLowerCase().trim(),
      );
      if (!isCompat) {
        incompatibleIds.push(row.id);
      }
    }

    if (incompatibleIds.length === 0) return 0;

    await this.prisma.valorCampoBeneficiario.updateMany({
      where: { id: { in: incompatibleIds } },
      data: { valor: null },
    });

    return incompatibleIds.length;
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
