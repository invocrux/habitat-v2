import { PrismaClient, Prisma, TipoEventoHistorial as PrismaTipoEvento } from "@prisma/client";
import {
  HistorialBeneficiario,
  TipoEventoHistorial,
} from "../../../domain/entities/historial-beneficiario.entity.js";
import { IHistorialBeneficiarioRepository } from "../../../domain/ports/repositories/historial-beneficiario.repository.port.js";

export class HistorialBeneficiarioPrismaRepository implements IHistorialBeneficiarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Convierte un valor nullable a formato Prisma JSON
   * Prisma requiere usar Prisma.JsonNull para valores null explícitos
   */
  private toJsonValue(value: Record<string, unknown> | null): Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined {
    if (value === null) return Prisma.JsonNull;
    if (value === undefined) return undefined;
    return value as Prisma.InputJsonValue;
  }

  async registrar(historial: HistorialBeneficiario): Promise<HistorialBeneficiario> {
    const result = await this.prisma.historialBeneficiario.create({
      data: {
        beneficiario_id: historial.beneficiarioId,
        tipo_evento: historial.tipoEvento as PrismaTipoEvento,
        descripcion: historial.descripcion,
        datos_anteriores: this.toJsonValue(historial.datosAnteriores),
        datos_nuevos: this.toJsonValue(historial.datosNuevos),
        usuario_id: historial.usuarioId,
        fecha_evento: historial.fechaEvento,
        metadata: this.toJsonValue(historial.metadata),
      },
    });

    return this.mapearDb(result);
  }

  async registrarMuchos(historiales: HistorialBeneficiario[]): Promise<void> {
    if (historiales.length === 0) return;

    await this.prisma.historialBeneficiario.createMany({
      data: historiales.map((h) => ({
        beneficiario_id: h.beneficiarioId,
        tipo_evento: h.tipoEvento as PrismaTipoEvento,
        descripcion: h.descripcion,
        datos_anteriores: this.toJsonValue(h.datosAnteriores),
        datos_nuevos: this.toJsonValue(h.datosNuevos),
        usuario_id: h.usuarioId,
        fecha_evento: h.fechaEvento,
        metadata: this.toJsonValue(h.metadata),
      })),
    });
  }

  async obtenerPorBeneficiarioId(beneficiarioId: string): Promise<HistorialBeneficiario[]> {
    const resultados = await this.prisma.historialBeneficiario.findMany({
      where: { beneficiario_id: beneficiarioId },
      orderBy: { fecha_evento: "desc" },
      include: {
        usuario: {
          select: {
            nombre: true,
            apellido: true,
            rol: {
              select: { nombre: true },
            },
          },
        },
      },
    });

    return resultados.map((r) => this.mapearDb(r));
  }

  async obtenerPorBeneficiarioIds(beneficiarioIds: string[]): Promise<HistorialBeneficiario[]> {
    if (beneficiarioIds.length === 0) return [];

    const resultados = await this.prisma.historialBeneficiario.findMany({
      where: { beneficiario_id: { in: beneficiarioIds } },
      orderBy: { fecha_evento: "desc" },
      include: {
        usuario: {
          select: {
            nombre: true,
            apellido: true,
            rol: {
              select: { nombre: true },
            },
          },
        },
      },
    });

    return resultados.map((r) => this.mapearDb(r));
  }

  private mapearDb(record: any): HistorialBeneficiario {
    const nombreCompleto = record.usuario
      ? `${record.usuario.nombre} ${record.usuario.apellido}`.trim()
      : null;
    const rolNombre = record.usuario?.rol?.nombre || null;

    return new HistorialBeneficiario({
      id: record.id,
      beneficiarioId: record.beneficiario_id,
      tipoEvento: record.tipo_evento as TipoEventoHistorial,
      descripcion: record.descripcion,
      datosAnteriores: record.datos_anteriores as Record<string, unknown> | null,
      datosNuevos: record.datos_nuevos as Record<string, unknown> | null,
      usuarioId: record.usuario_id,
      usuarioNombre: nombreCompleto,
      usuarioRol: rolNombre,
      fechaEvento: record.fecha_evento,
      metadata: record.metadata as Record<string, unknown> | null,
    });
  }
}
