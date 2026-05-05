import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { FaseBeneficiario } from "../entities/beneficiario.entity.js";

export interface ValorConConteo {
  valor: string;
  count: number;
  /** Raw DB variants that were collapsed into this normalized bucket */
  rawVariants: string[];
}

export interface ObtenerValoresUnicosCampoResponse {
  valores: string[];
  tieneVacios: boolean;
  conteos: ValorConConteo[];
  countVacios: number;
}

/** Normalize a field value for grouping: trim + collapse internal spaces + uppercase */
function normalizeValor(v: string): string {
  return v.trim().replace(/\s+/g, " ").toUpperCase();
}

export class ObtenerValoresUnicosCampoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
  ) {}

  async ejecutar(
    proyectoId: string,
    columnaId: string,
    fase?: FaseBeneficiario,
  ): Promise<ObtenerValoresUnicosCampoResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    const resultado = await this.beneficiarioRepository.obtenerValoresUnicosCampo(
      proyectoId,
      columnaId,
      fase,
    );

    // Normalize: group raw DB values that differ only by case / leading-trailing /
    // multiple spaces into a single canonical bucket.
    const buckets = new Map<string, { canonicalValor: string; count: number; rawVariants: string[] }>();

    for (const item of resultado.conteos) {
      const key = normalizeValor(item.valor);
      const existing = buckets.get(key);
      if (existing) {
        existing.count += item.count;
        existing.rawVariants.push(item.valor);
      } else {
        buckets.set(key, {
          canonicalValor: key, // Display value is the normalized (uppercase, trimmed) form
          count: item.count,
          rawVariants: [item.valor],
        });
      }
    }

    const conteos: ValorConConteo[] = Array.from(buckets.values())
      .map((b) => ({ valor: b.canonicalValor, count: b.count, rawVariants: b.rawVariants }))
      .sort((a, b) => a.valor.localeCompare(b.valor));

    const valores = conteos.map((c) => c.valor);

    return {
      valores,
      tieneVacios: resultado.tieneVacios,
      conteos,
      countVacios: resultado.countVacios,
    };
  }
}
