import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import {
  ConfigTablaConsolidada,
  ConfigTablaFiltros,
} from "../entities/tabla-consolidada.entity.js";

export interface DatosTablaConsolidadaHeader {
  key: string;
  label: string;
}

export interface DatosTablaConsolidadaResponse {
  tipo: "DATOS" | "AGREGACION";
  headers: DatosTablaConsolidadaHeader[];
  rows: Record<string, any>[];
  total: number;
}

export class ObtenerDatosTablaConsolidadaUseCase {
  constructor(
    private readonly tablaConsolidadaRepository: ITablaConsolidadaRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
  ) {}

  async ejecutar(proyectoId: string, tablaId: string): Promise<DatosTablaConsolidadaResponse> {
    const tablas = await this.tablaConsolidadaRepository.listarTablasPorProyecto(proyectoId);
    const tabla = tablas.find((t) => t.id === tablaId);

    if (!tabla) {
      throw new Error("Tabla no encontrada");
    }

    if (tabla.tipo === "AGREGACION") {
      return this.obtenerDatosAgregados(proyectoId, tabla.config);
    }

    return this.obtenerDatosBeneficiarios(proyectoId, tabla.columnas);
  }

  // ─── Tabla tipo DATOS: una fila por beneficiario ───────────────────────────

  private async obtenerDatosBeneficiarios(
    proyectoId: string,
    columnas: { id: string; label: string; fase: string }[],
  ): Promise<DatosTablaConsolidadaResponse> {
    const columnaIds = columnas.map((col) => col.id);

    const beneficiarios = await this.beneficiarioRepository.obtenerTodosPorProyectoConValores(
      proyectoId,
      columnaIds,
    );

    const headers: DatosTablaConsolidadaHeader[] = columnas.map((col) => ({
      key: col.id,
      label: col.label,
    }));

    const rows: Record<string, any>[] = beneficiarios.map((b) => {
      const row: Record<string, any> = { id: b.id };
      for (const col of columnas) {
        row[col.id] = b.valores[col.label] ?? null;
      }
      return row;
    });

    return { tipo: "DATOS", headers, rows, total: beneficiarios.length };
  }

  // ─── Tabla tipo AGREGACION: una fila por valor del campo agrupador ─────────

  private async obtenerDatosAgregados(
    proyectoId: string,
    config: ConfigTablaConsolidada | null,
  ): Promise<DatosTablaConsolidadaResponse> {
    if (!config) {
      return { tipo: "AGREGACION", headers: [], rows: [], total: 0 };
    }

    if (this.esConfigTablaFiltros(config)) {
      return this.obtenerDatosTablaFiltros(proyectoId, config);
    }

    const conteo = await this.beneficiarioRepository.contarPorValorCampo(
      proyectoId,
      config.campoAgrupadorId,
    );

    const opcionesBase = config.campoAgrupadorOpciones ?? [];

    let items: { valor: string; count: number }[];

    if (opcionesBase.length > 0) {
      items = opcionesBase.map((opcion) => ({
        valor: opcion,
        count: conteo.find((c) => c.valor === opcion)?.count ?? 0,
      }));
      // Valores que existen en DB pero no están en opciones (datos legacy)
      for (const c of conteo) {
        if (!opcionesBase.includes(c.valor)) {
          items.push({ valor: c.valor, count: c.count });
        }
      }
    } else {
      items = conteo;
    }

    const total = items.reduce((sum, item) => sum + item.count, 0);

    const headers: DatosTablaConsolidadaHeader[] = [
      { key: "valor", label: config.campoAgrupadorLabel },
      { key: "count", label: "CANTIDAD" },
    ];

    const rows: Record<string, any>[] = items.map((item, index) => ({
      id: `agg-${index}`,
      valor: item.valor,
      count: item.count,
    }));

    return { tipo: "AGREGACION", headers, rows, total };
  }

  private async obtenerDatosTablaFiltros(
    proyectoId: string,
    config: ConfigTablaFiltros,
  ): Promise<DatosTablaConsolidadaResponse> {
    const filas = config.filas ?? [];

    const rows = await Promise.all(
      filas.map(async (fila, index) => {
        const cantidad = await this.beneficiarioRepository.contarConCondiciones(
          proyectoId,
          fila.condiciones.map((condicion) => ({
            columnaId: condicion.columnaId,
            valores: condicion.valores,
          })),
          config.filtroResponsable
            ? {
                columnaId: config.filtroResponsable.columnaId,
                valor: config.filtroResponsable.valor,
              }
            : undefined,
        );

        return {
          id: `filtro-${index}`,
          nombre: fila.nombre,
          cantidad,
        };
      }),
    );

    const total = rows.reduce((sum, row) => sum + Number(row.cantidad ?? 0), 0);

    return {
      tipo: "AGREGACION",
      headers: [
        { key: "nombre", label: "NOMBRE" },
        { key: "cantidad", label: "CANTIDAD" },
      ],
      rows,
      total,
    };
  }

  private esConfigTablaFiltros(config: ConfigTablaConsolidada): config is ConfigTablaFiltros {
    return (
      typeof config === "object" &&
      config !== null &&
      "modoConstruccion" in config &&
      "filas" in config
    );
  }
}
