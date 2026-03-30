import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";

export interface DatosTablaConsolidadaHeader {
  key: string;
  label: string;
}

export interface DatosTablaConsolidadaResponse {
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
    // 1. Obtener la tabla para saber qué columnas incluir
    const tablas = await this.tablaConsolidadaRepository.listarTablasPorProyecto(proyectoId);
    const tabla = tablas.find((t) => t.id === tablaId);

    if (!tabla) {
      throw new Error("Tabla no encontrada");
    }

    // 2. Extraer IDs de columnas de la tabla
    const columnaIds = tabla.columnas.map((col) => col.id);

    // 3. Obtener todos los beneficiarios del proyecto (todas las fases) con sus valores
    const beneficiarios = await this.beneficiarioRepository.obtenerTodosPorProyectoConValores(
      proyectoId,
      columnaIds,
    );

    // 4. Construir headers desde las columnas de la tabla
    const headers: DatosTablaConsolidadaHeader[] = tabla.columnas.map((col) => ({
      key: col.id,
      label: col.label,
    }));

    // 5. Construir rows: cada beneficiario con sus valores por colId (key = col.id)
    const rows: Record<string, any>[] = beneficiarios.map((b) => {
      const row: Record<string, any> = { id: b.id };
      for (const col of tabla.columnas) {
        // Los valores están indexados por nombre del campo
        row[col.id] = b.valores[col.label] ?? null;
      }
      return row;
    });

    return { headers, rows, total: beneficiarios.length };
  }
}
